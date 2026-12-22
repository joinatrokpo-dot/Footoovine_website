import { sql } from '@payloadcms/db-postgres'
import type { Payload } from 'payload'

import { userHasPermission } from '@/access/isAdmin'
import { logAction } from '@/lib/adminLog'
import { notifyAdmins, notifyUser } from '@/lib/notify'
import { refund } from '@/lib/payment/simulated'
import { awaitingMobileMoney, releasePayout } from '@/lib/payouts'
import { CLAIM_MOTIFS } from '@/lib/prototype-data'
import type { BuyerReturnChoice } from '@/lib/rules/payoutDecision'
import { withTransaction } from '@/lib/transaction'
import type { Order, User } from '@/payload-types'

type Result = { ok: true } | { ok: false; error: string }
type Db = Parameters<Parameters<typeof withTransaction>[1]>[1]

const idOf = (v: unknown) => (v && typeof v === 'object' && 'id' in v ? v.id : v)
const NOT_FOUND = { ok: false as const, error: 'Commande introuvable.' }

async function buyersOrder(payload: Payload, user: User | null, orderId: unknown): Promise<Order | null> {
  const id = Number(orderId)
  if (!user || !Number.isInteger(id) || id <= 0) return null
  const order = await payload.findByID({ collection: 'orders', id, depth: 0, disableErrors: true })
  // Same answer for "missing" and "not yours", so order ids cannot be probed.
  return order && idOf(order.buyer) === user.id ? order : null
}

// Atomic: records the buyer's single answer only while the return window is still open,
// so a double click or an answer racing the automatic payout cannot both win.
async function recordAnswer(db: Db, orderId: number, choice: BuyerReturnChoice, payoutStatus: Order['payoutStatus']) {
  const res = await db.execute(sql`
    UPDATE orders SET buyer_return_choice = ${choice}, payout_status = ${payoutStatus}, updated_at = now()
    WHERE id = ${orderId} AND status IN ('Remise au livreur', 'Livrée') AND delivery_sent_at IS NOT NULL
      AND buyer_return_choice IS NULL
      AND payout_status = 'En attente du retour'
    RETURNING id`)
  return res.rows.length === 1
}

async function refusal(payload: Payload, orderId: number): Promise<Result> {
  const order = await payload.findByID({ collection: 'orders', id: orderId, depth: 0 })
  if (!order.deliverySentAt) return { ok: false, error: 'Le colis n’a pas encore été envoyé.' }
  if (order.payoutStatus === 'Reversement déclenché') return { ok: false, error: 'Le délai de retour est terminé.' }
  return { ok: false, error: 'Vous avez déjà répondu pour cette commande.' }
}

const CHOICES: BuyerReturnChoice[] = ['ok', 'issue', 'not_received']

// The buyer's answer to "Avez-vous reçu votre colis ?". 'issue' only opens the claim form (submitClaim records it).
export async function respondToDeliveryAs(
  payload: Payload,
  user: User | null,
  orderId: unknown,
  choice: unknown,
): Promise<Result | { ok: true; next: 'claim_form' }> {
  if (!CHOICES.includes(choice as BuyerReturnChoice)) return { ok: false, error: 'Réponse inconnue.' }
  const order = await buyersOrder(payload, user, orderId)
  if (!order) return NOT_FOUND

  if (choice === 'issue') {
    const open =
      (order.status === 'Remise au livreur' || order.status === 'Livrée') &&
      order.deliverySentAt &&
      !order.buyerReturnChoice &&
      order.payoutStatus === 'En attente du retour'
    return open ? { ok: true, next: 'claim_form' } : refusal(payload, order.id)
  }

  if (choice === 'ok') {
    const recorded = await withTransaction(payload, (_req, db) => recordAnswer(db, order.id, 'ok', 'En attente du retour'))
    if (!recorded) return refusal(payload, order.id)
    // If this fails, the return job retries orders answered 'ok' that are still unpaid.
    await releasePayout(payload, order.id, 'acheteur')
    return { ok: true }
  }

  const recorded = await withTransaction(payload, async (req, db) => {
    if (!(await recordAnswer(db, order.id, 'not_received', 'Suspendu (non-réception)'))) return false
    await payload.create({
      collection: 'claims',
      data: { order: order.id, buyer: user!.id, type: 'non_reception', description: 'Colis non reçu.', status: 'ouverte' },
      req,
    })
    await notifyAdmins(req, 'reclamations', {
      kind: 'alerte',
      message: `Alerte : colis non reçu pour la commande ${order.number}. Reversement suspendu.`,
      order: order.id,
    })
    return true
  })
  return recorded ? { ok: true } : refusal(payload, order.id)
}

export async function submitClaimAs(
  payload: Payload,
  user: User | null,
  input: { orderId?: unknown; motif?: unknown; description?: unknown; photoIds?: unknown },
): Promise<Result> {
  if (!CLAIM_MOTIFS.includes(input.motif as (typeof CLAIM_MOTIFS)[number])) return { ok: false, error: 'Choisissez un motif.' }
  const description = typeof input.description === 'string' ? input.description.trim().slice(0, 2000) : ''
  if (!description) return { ok: false, error: 'Décrivez le problème.' }
  const photoIds = Array.isArray(input.photoIds) ? [...new Set(input.photoIds.map(Number))] : []
  if (photoIds.length > 10 || !photoIds.every((id) => Number.isInteger(id) && id > 0)) {
    return { ok: false, error: 'Photos invalides.' }
  }
  const order = await buyersOrder(payload, user, input.orderId)
  if (!order) return NOT_FOUND

  // Evidence photos must be the buyer's own, uploaded as claim evidence (private to the buyer and the team).
  if (photoIds.length) {
    const { totalDocs } = await payload.count({
      collection: 'media',
      where: { and: [{ id: { in: photoIds } }, { owner: { equals: user!.id } }, { usage: { equals: 'reclamation' } }] },
    })
    if (totalDocs !== photoIds.length) return { ok: false, error: 'Photos invalides.' }
  }

  const recorded = await withTransaction(payload, async (req, db) => {
    if (!(await recordAnswer(db, order.id, 'issue', 'Suspendu (réclamation)'))) return false
    await payload.create({
      collection: 'claims',
      data: {
        order: order.id,
        buyer: user!.id,
        type: 'reclamation',
        motif: input.motif as (typeof CLAIM_MOTIFS)[number],
        description,
        photos: photoIds,
        status: 'ouverte',
      },
      req,
    })
    await notifyAdmins(req, 'reclamations', {
      kind: 'reclamation',
      message: `Réclamation sur la commande ${order.number} : ${input.motif}. Reversement suspendu.`,
      order: order.id,
    })
    return true
  })
  return recorded ? { ok: true } : refusal(payload, order.id)
}

// Team decision on an open claim or alert: pay the seller, or refund the buyer and cancel the order.
export async function resolveClaimAs(
  payload: Payload,
  user: User | null,
  claimId: number,
  decision: 'reverser' | 'rembourser',
  adminNote?: string,
): Promise<Result> {
  if (!userHasPermission(user, 'reclamations')) return { ok: false, error: 'Action réservée à l’équipe.' }
  const claim = await payload.findByID({ collection: 'claims', id: claimId, depth: 0, disableErrors: true })
  if (!claim || claim.status !== 'ouverte') return { ok: false, error: 'Réclamation introuvable ou déjà traitée.' }
  const order = await payload.findByID({ collection: 'orders', id: idOf(claim.order) as number, depth: 0 })
  if (order.paymentStatus !== 'retenu') return { ok: false, error: 'Le paiement de cette commande est déjà réglé.' }

  if (decision === 'reverser' && (await awaitingMobileMoney(payload, order))) {
    return {
      ok: false,
      error: 'Le/la vendeur(se) n’a pas encore donné son numéro Mobile Money. Il/elle est prévenu(e) : réessaie quand son numéro sera enregistré.',
    }
  }

  const status = decision === 'reverser' ? 'résolue_reversement' : 'résolue_remboursement'
  const total = order.priceFcfa
  // Conditional updates: if two team members settle the same claim at once, only one goes through.
  const settled = await withTransaction(payload, async (req, db) => {
    const claimRes = await db.execute(sql`
      UPDATE claims SET status = ${status}, admin_note = ${adminNote ?? null}, updated_at = now()
      WHERE id = ${claim.id} AND status = 'ouverte' RETURNING id`)
    if (claimRes.rows.length !== 1) return false
    if (decision === 'reverser') {
      // Same transaction: if the payout fails, the claim stays open and the team can try again.
      const payout = await releasePayout(payload, order.id, 'admin', new Date(), { req, db })
      if (payout !== 'released') throw new Error('Paiement déjà réglé')
      return true
    }

    const orderRes = await db.execute(sql`
      UPDATE orders SET status = 'Annulée', payment_status = 'remboursé', updated_at = now()
      WHERE id = ${order.id} AND payment_status = 'retenu' RETURNING id`)
    if (orderRes.rows.length !== 1) throw new Error('Paiement déjà réglé')
    // shortcut: simulated provider; with a real one, refund after commit (or idempotently keyed by order id).
    await refund(order.id, total)
    const message = `Commande ${order.number} annulée : le/la client(e) est remboursé(e) de ${total} FCFA.`
    await notifyUser(req, idOf(order.buyer) as number, { kind: 'reclamation', message, order: order.id })
    await notifyUser(req, idOf(order.seller) as number, { kind: 'reclamation', message, order: order.id })
    return true
  })
  if (!settled) return { ok: false, error: 'Réclamation déjà traitée.' }
  await logAction(
    payload,
    user,
    `Réclamation de la commande ${order.number} : ${decision === 'reverser' ? 'reversé au/à la vendeur(se)' : `remboursé ${total} FCFA au/à la client(e)`}`,
  )
  return { ok: true }
}
