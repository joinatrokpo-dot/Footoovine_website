import { sql } from '@payloadcms/db-postgres'
import { createLocalReq, type Payload, type TaskConfig } from 'payload'

import { notifyUser } from '@/lib/notify'
import { releasePayout } from '@/lib/payouts'
import { returnTimeline } from '@/lib/rules/returnTimeline'
import { withTransaction } from '@/lib/transaction'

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
        { status: { in: ['Remise au livreur', 'Livrée'] } },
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
    // Only the date column is written, and only if the buyer, the team or a refund did not act in the meantime.
    const notifyAndDate = (
      column: 'first_notice_at' | 'last_reminder_at',
      notice: { kind: 'retour_colis' | 'rappel_retour'; message: string },
    ) =>
      withTransaction(payload, async (tx, db) => {
        const res = await db.execute(sql`
          UPDATE orders SET ${sql.identifier(column)} = ${now.toISOString()}, updated_at = now()
          WHERE id = ${order.id} AND payout_status = 'En attente du retour' AND payment_status = 'retenu'
            AND buyer_return_choice IS NULL RETURNING id`)
        if (res.rows.length !== 1) return false
        await notifyUser(tx, buyer, { ...notice, link: `/compte/acheteur/commandes/${order.id}`, order: order.id })
        return true
      })

    if (!firstNoticeAt) {
      if (now < t.firstNoticeDueAt) continue
      const sent = await notifyAndDate('first_notice_at', {
        kind: 'retour_colis',
        message: `Avez-vous reçu votre colis (commande ${order.number}) ? Vous avez 48 h pour répondre.`,
      })
      if (sent) stats.notices++
      continue
    }
    if (t.deadlinePassed) {
      if ((await releasePayout(payload, order.id, 'automatique', now)) === 'released') stats.payouts++
      continue
    }
    if (t.nextReminderAt && now >= t.nextReminderAt) {
      const sent = await notifyAndDate('last_reminder_at', {
        kind: 'rappel_retour',
        message: `Rappel : confirmez la réception de votre commande ${order.number}.`,
      })
      if (sent) stats.reminders++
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
