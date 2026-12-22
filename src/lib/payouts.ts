import { sql } from '@payloadcms/db-postgres'
import { createLocalReq, type Payload, type PayloadRequest } from 'payload'

import { userHasPermission } from '@/access/isAdmin'
import { logAction } from '@/lib/adminLog'
import { notifyAdmins, notifyUser } from '@/lib/notify'
import { isTestPayment } from '@/lib/payment/simulated'
import { decidePayout } from '@/lib/rules/payoutDecision'
import { returnTimeline } from '@/lib/rules/returnTimeline'
import { type Transaction, withTransaction } from '@/lib/transaction'
import type { Order, User } from '@/payload-types'

const idOf = (v: unknown) => (v && typeof v === 'object' && 'id' in v ? v.id : v)
const date = (v?: string | null) => (v ? new Date(v) : null)

export type PayoutTrigger = 'acheteur' | 'automatique' | 'admin'

// No Mobile Money number, nowhere to send the money: true, and the seller is asked for it (once per order).
export async function awaitingMobileMoney(payload: Payload, order: Order, req?: PayloadRequest): Promise<boolean> {
  const id = idOf(order.seller) as number
  const seller = await payload.findByID({ collection: 'users', id, depth: 0, req })
  if (seller.payoutMobileMoney) return false
  const { totalDocs } = await payload.count({
    collection: 'notifications',
    where: { and: [{ recipient: { equals: id } }, { order: { equals: order.id } }, { kind: { equals: 'reversement' } }] },
  })
  if (totalDocs === 0) {
    const notice = await createLocalReq({}, payload)
    await notifyUser(notice, id, {
      kind: 'reversement',
      message: `Ajoute ton numéro Mobile Money pour recevoir ${order.sellerShareFcfa} FCFA (commande ${order.number}).`,
      link: '/compte/vendeur',
      order: order.id,
    })
    await notifyAdmins(notice, 'reversements', {
      kind: 'reversement',
      message: `Commande ${order.number} : le/la vendeur(se) n’a pas de numéro Mobile Money, ${order.sellerShareFcfa} FCFA en attente.`,
      link: '/admin',
      order: order.id,
    })
  }
  return true
}

// Marks the seller's share as owed if the rules allow it; the team then sends the money by hand. Safe to call any number of times, even concurrently.
// With `outer`, the payout joins the caller's transaction: both commit or neither does.
export async function releasePayout(
  payload: Payload,
  orderId: number,
  trigger: PayoutTrigger,
  now = new Date(),
  outer?: Transaction,
): Promise<'released' | 'already_done' | 'held'> {
  const order = await payload.findByID({ collection: 'orders', id: orderId, depth: 0, req: outer?.req })
  const payoutDone = order.paymentStatus !== 'retenu' || order.payoutStatus === 'Reversement déclenché'

  let decision: ReturnType<typeof decidePayout>
  if (trigger === 'admin') {
    // The team settles a claim: its decision overrides the buyer's answer.
    decision = payoutDone ? 'wait' : 'release'
  } else {
    const open = (type: string) =>
      payload
        .count({
          collection: 'claims',
          where: { and: [{ order: { equals: orderId } }, { type: { equals: type } }, { status: { equals: 'ouverte' } }] },
        })
        .then((r) => r.totalDocs)
    const sentAt = date(order.deliverySentAt)
    decision = decidePayout({
      buyerReturnChoice: order.buyerReturnChoice,
      openClaims: await open('reclamation'),
      openAlerts: await open('non_reception'),
      deadlinePassed: sentAt ? returnTimeline(date(order.firstNoticeAt), sentAt, now).deadlinePassed : false,
      payoutDone,
    })
  }
  if (decision !== 'release') return payoutDone ? 'already_done' : 'held'

  // Still 'En attente du retour': the return job tries again once the number is there.
  if (await awaitingMobileMoney(payload, order, outer?.req)) return 'held'

  const seller = idOf(order.seller) as number
  const pay = async ({ req, db }: Transaction) => {
    // Conditional update first: a refund, a claim or another payout that got there before us wins, and nothing is owed.
    const res = await db.execute(sql`
      UPDATE orders SET payment_status = 'reversé', payout_status = 'Reversement déclenché', updated_at = now()
      WHERE id = ${order.id} AND payment_status = 'retenu'
        AND (${trigger === 'admin'} OR payout_status = 'En attente du retour') RETURNING id`)
    if (res.rows.length !== 1) return 'already_done' as const
    await payload.create({
      collection: 'payouts',
      data: { order: order.id, seller, amountFcfa: order.sellerShareFcfa, trigger },
      req,
    })
    await notifyUser(req, seller, {
      kind: 'reversement',
      message: `Vente confirmée (commande ${order.number}) : Footoovine va t’envoyer ${order.sellerShareFcfa} FCFA.`,
      link: `/compte/vendeur/commandes/${order.id}`,
      order: order.id,
    })
    await notifyAdmins(req, 'reversements', {
      kind: 'reversement',
      message: isTestPayment(order.paymentReference)
        ? `Paiement test (commande ${order.number}) : ne rien envoyer au/à la vendeur(se).`
        : `Vendeur(se) à payer : ${order.sellerShareFcfa} FCFA (commande ${order.number}).`,
      link: '/admin',
      order: order.id,
    })
    return 'released' as const
  }
  return outer ? pay(outer) : withTransaction(payload, (req, db) => pay({ req, db }))
}

// The team has sent the money by hand. Works once per payout, even if two admins click together.
export async function markPayoutPaidAs(
  payload: Payload,
  user: User | null,
  payoutId: unknown,
  reference?: unknown,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!userHasPermission(user, 'reversements')) return { ok: false, error: 'Action réservée à l’équipe.' }
  const id = Number(payoutId)
  if (!Number.isInteger(id) || id <= 0) return { ok: false, error: 'Paiement introuvable.' }
  const payout = await payload.findByID({ collection: 'payouts', id, depth: 1, disableErrors: true })
  if (!payout) return { ok: false, error: 'Paiement introuvable.' }
  if (typeof payout.order !== 'object' || isTestPayment(payout.order.paymentReference))
    return { ok: false, error: 'Paiement test : rien à envoyer.' }
  const ref = typeof reference === 'string' ? reference.trim().slice(0, 100) || null : null
  const { rows } = await withTransaction(payload, (_req, db) =>
    db.execute(sql`
      UPDATE payouts SET paid_at = now(), paid_by_id = ${user!.id}, reference = ${ref}, updated_at = now()
      WHERE id = ${id} AND paid_at IS NULL RETURNING id`),
  )
  if (rows.length !== 1) return { ok: false, error: 'Cet envoi est déjà noté.' }
  await logAction(payload, user, `Envoyé ${payout.amountFcfa} FCFA (commande ${payout.order.number})`)
  return { ok: true }
}
