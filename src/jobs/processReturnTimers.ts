import { sql } from '@payloadcms/db-postgres'
import { createLocalReq, type Payload, type TaskConfig } from 'payload'

import { sendMail } from '@/lib/email/send'
import { notifyAdmins, notifyUser } from '@/lib/notify'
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

const HOUR = 60 * 60 * 1000
export const SELLER_REMINDER_EVERY_MS = 24 * HOUR
export const TEAM_ALERT_AFTER_MS = 48 * HOUR

// Paid orders not handed to the courier yet: the seller is reminded 24 h after payment, then every 24 h
// (bell, phone, e-mail); the « commandes » team is told once at 48 h. Stops as soon as « Livraison envoyée » is
// clicked or the order is cancelled. A stopped job catches up with one reminder, not several.
export async function processLateShipments(payload: Payload, now = new Date()) {
  const req = await createLocalReq({}, payload)
  const stats = { sellerReminders: 0, teamAlerts: 0 }
  const { docs } = await payload.find({
    collection: 'orders',
    where: {
      and: [
        { status: { equals: 'Payée' } },
        { deliverySentAt: { exists: false } },
        { createdAt: { less_than_equal: new Date(now.getTime() - SELLER_REMINDER_EVERY_MS).toISOString() } },
      ],
    },
    depth: 1,
    limit: 0,
    req,
  })

  for (const order of docs) {
    // One broken order (e.g. seller account deleted) must not stop the reminders of the others.
    try {
      const paidAt = new Date(order.createdAt)
      const seller = typeof order.seller === 'object' ? order.seller : null
      const sellerId = idOf(order.seller) as number
      const waitedH = Math.floor((now.getTime() - paidAt.getTime()) / HOUR)

      const lastReminder = date(order.sellerRemindedAt)
      // The conditional UPDATE writes the date only if the order still waits for the courier: one reminder even if two runs overlap.
      // Defensive: orders.seller_id is NOT NULL today; without a seller only the team alert below would run.
      if (sellerId && (!lastReminder || now.getTime() - lastReminder.getTime() >= SELLER_REMINDER_EVERY_MS)) {
        const done = await withTransaction(payload, async (tx, db) => {
          const res = await db.execute(sql`
            UPDATE orders SET seller_reminded_at = ${now.toISOString()}, updated_at = now()
            WHERE id = ${order.id} AND status = 'Payée' AND delivery_sent_at IS NULL
              AND (seller_reminded_at IS NULL OR seller_reminded_at <= ${new Date(now.getTime() - SELLER_REMINDER_EVERY_MS).toISOString()})
            RETURNING id`)
          if (res.rows.length !== 1) return false
          await notifyUser(tx, sellerId, {
            kind: 'relance_envoi',
            message: `Commande ${order.number} payée il y a ${waitedH} h : remets le colis au livreur, puis clique sur « Livraison envoyée ».`,
            link: `/compte/vendeur/commandes/${order.id}`,
            order: order.id,
          })
          return true
        })
        if (done) {
          stats.sellerReminders++
          // A failed e-mail must not delay the team alert below: the bell reminder is already saved.
          if (seller?.email) {
            await sendMail(payload, {
              to: seller.email,
              firstName: seller.firstName,
              subject: `Ta commande ${order.number} attend le livreur`,
              paragraphs: [
                `Le/la client(e) a payé la commande <strong>${order.number}</strong> il y a ${waitedH} h, et le colis n’est pas encore parti.`,
                'Remets-le au livreur dès que possible, puis clique sur « Livraison envoyée » dans ton espace vendeur(se). Tu es payé(e) une fois que le/la client(e) l’a reçu.',
              ],
              button: { label: 'Voir la commande', path: `/compte/vendeur/commandes/${order.id}` },
            }).catch((err) => payload.logger.error({ err, orderId: order.id }, 'E-mail de relance vendeur non envoyé'))
          }
        }
      }

      if (!order.teamAlertedAt && now.getTime() - paidAt.getTime() >= TEAM_ALERT_AFTER_MS) {
        const done = await withTransaction(payload, async (tx, db) => {
          const res = await db.execute(sql`
            UPDATE orders SET team_alerted_at = ${now.toISOString()}, updated_at = now()
            WHERE id = ${order.id} AND status = 'Payée' AND delivery_sent_at IS NULL AND team_alerted_at IS NULL
            RETURNING id`)
          if (res.rows.length !== 1) return false
          await notifyAdmins(tx, 'commandes', {
            kind: 'relance_envoi',
            message: `Commande ${order.number} payée il y a ${waitedH} h et toujours pas remise au livreur : appelle le vendeur.`,
            link: '/admin?section=commandes',
            order: order.id,
          })
          return true
        })
        if (done) stats.teamAlerts++
      }
    } catch (err) {
      payload.logger.error({ err, orderId: order.id }, 'Relance vendeur impossible pour cette commande')
    }
  }
  return stats
}

export const processReturnTimersTask: TaskConfig = {
  slug: 'processReturnTimers',
  label: 'Commandes : relance des vendeurs, retour client(e), rappels et délais',
  schedule: [{ cron: '0 */15 * * * *', queue: 'default' }],
  // Both passes run even if one fails; the task still fails afterwards so the error shows in the job log.
  handler: async ({ req }) => {
    const [returns, late] = await Promise.allSettled([processReturnTimers(req.payload), processLateShipments(req.payload)])
    const errors = [returns, late].flatMap((r) => (r.status === 'rejected' ? [r.reason] : []))
    if (errors.length) throw errors.length === 1 ? errors[0] : new AggregateError(errors, 'Les deux passes ont échoué')
    return {
      output: {
        ...(returns.status === 'fulfilled' ? returns.value : {}),
        ...(late.status === 'fulfilled' ? late.value : {}),
      },
    }
  },
}
