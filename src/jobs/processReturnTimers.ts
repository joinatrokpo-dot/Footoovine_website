import { createLocalReq, type Payload, type TaskConfig } from 'payload'

import { notifyUser } from '@/lib/notify'
import { releasePayout } from '@/lib/payouts'
import { returnTimeline } from '@/lib/rules/returnTimeline'

const idOf = (v: unknown) => (v && typeof v === 'object' && 'id' in v ? v.id : v)
const date = (v?: string | null) => (v ? new Date(v) : null)

// Runs every 15 min: first "did you receive your parcel?" notice at +6 h, then at most one reminder per run,
// automatic payout after 48 h without an answer (unless a claim or alert is open).
// `now` is injectable so tests can move the clock.
export async function processReturnTimers(payload: Payload, now = new Date()) {
  const req = await createLocalReq({}, payload)
  const stats = { notices: 0, reminders: 0, payouts: 0 }
  const { docs } = await payload.find({
    collection: 'orders',
    where: {
      and: [
        { status: { equals: 'Remise au livreur' } },
        { deliverySentAt: { exists: true } },
        { payoutStatus: { equals: 'En attente du retour' } },
      ],
    },
    depth: 0,
    limit: 0,
    req,
  })

  for (const order of docs) {
    // Answered 'ok' but still unpaid (the payout after the answer failed): retry it.
    if (order.buyerReturnChoice) {
      if ((await releasePayout(payload, order.id, 'acheteur', now)) === 'released') stats.payouts++
      continue
    }
    const firstNoticeAt = date(order.firstNoticeAt)
    const t = returnTimeline(firstNoticeAt, new Date(order.deliverySentAt!), now, date(order.lastReminderAt))
    const buyer = idOf(order.buyer) as number
    const link = `/compte/acheteur/commandes/${order.id}`

    if (!firstNoticeAt) {
      if (now < t.firstNoticeDueAt) continue
      await notifyUser(req, buyer, {
        kind: 'retour_colis',
        message: `Avez-vous reçu votre colis (commande ${order.number}) ? Vous avez 48 h pour répondre.`,
        link,
        order: order.id,
      })
      await payload.update({ collection: 'orders', id: order.id, data: { firstNoticeAt: now.toISOString() }, req })
      stats.notices++
      continue
    }
    if (t.deadlinePassed) {
      if ((await releasePayout(payload, order.id, 'automatique', now)) === 'released') stats.payouts++
      continue
    }
    if (t.nextReminderAt && now >= t.nextReminderAt) {
      await notifyUser(req, buyer, {
        kind: 'rappel_retour',
        message: `Rappel : confirmez la réception de votre commande ${order.number}.`,
        link,
        order: order.id,
      })
      await payload.update({ collection: 'orders', id: order.id, data: { lastReminderAt: now.toISOString() }, req })
      stats.reminders++
    }
  }
  return stats
}

export const processReturnTimersTask: TaskConfig = {
  slug: 'processReturnTimers',
  label: 'Retour acheteur : notifications, rappels et délais',
  schedule: [{ cron: '0 */15 * * * *', queue: 'default' }],
  handler: async ({ req }) => ({ output: await processReturnTimers(req.payload) }),
}
