import type { Payload } from 'payload'

import { notifyUser } from '@/lib/notify'
import { releaseToSeller } from '@/lib/payment/simulated'
import { decidePayout } from '@/lib/rules/payoutDecision'
import { returnTimeline } from '@/lib/rules/returnTimeline'
import { withTransaction } from '@/lib/transaction'

const idOf = (v: unknown) => (v && typeof v === 'object' && 'id' in v ? v.id : v)
const date = (v?: string | null) => (v ? new Date(v) : null)

export type PayoutTrigger = 'acheteur' | 'automatique' | 'admin'

// Pays the seller's share if the rules allow it. Safe to call any number of times, even concurrently.
export async function releasePayout(
  payload: Payload,
  orderId: number,
  trigger: PayoutTrigger,
  now = new Date(),
): Promise<'released' | 'already_done' | 'held'> {
  const order = await payload.findByID({ collection: 'orders', id: orderId, depth: 0 })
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

  const seller = idOf(order.seller) as number
  try {
    return await withTransaction(payload, async (req) => {
      // Insert first: a concurrent second call blocks on the unique index, then fails and rolls back.
      const payout = await payload.create({
        collection: 'payouts',
        data: { order: order.id, seller, amountFcfa: order.sellerShareFcfa, trigger },
        req,
      })
      // shortcut: simulated provider; with a real one, call it after commit (or idempotently keyed by payout id).
      const { reference } = await releaseToSeller(order.id, order.sellerShareFcfa)
      await payload.update({ collection: 'payouts', id: payout.id, data: { reference }, req })
      await payload.update({
        collection: 'orders',
        id: order.id,
        data: { payoutStatus: 'Reversement déclenché', paymentStatus: 'reversé' },
        req,
      })
      await notifyUser(req, seller, {
        kind: 'reversement',
        message: `Reversement de ${order.sellerShareFcfa} FCFA déclenché pour la commande ${order.number}.`,
        link: `/compte/vendeur/commandes/${order.id}`,
        order: order.id,
      })
      return 'released' as const
    })
  } catch (error) {
    const { totalDocs } = await payload.count({ collection: 'payouts', where: { order: { equals: order.id } } })
    if (totalDocs > 0) return 'already_done'
    throw error
  }
}
