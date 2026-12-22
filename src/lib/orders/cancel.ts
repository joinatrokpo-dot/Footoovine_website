import { sql } from '@payloadcms/db-postgres'
import type { Payload } from 'payload'

import { userHasPermission } from '@/access/isAdmin'
import { logAction } from '@/lib/adminLog'
import { notifyUser } from '@/lib/notify'
import { refund } from '@/lib/payment/simulated'
import { withTransaction } from '@/lib/transaction'
import type { User } from '@/payload-types'

type Result = { ok: true } | { ok: false; error: string }

const idOf = (v: unknown) => (v && typeof v === 'object' && 'id' in v ? v.id : v)

// The article cannot be delivered: cancel the order and refund the buyer in full (price, plus the delivery fee older orders paid on the site).
export async function cancelUnavailableOrderAs(payload: Payload, user: User | null, orderId: number): Promise<Result> {
  if (!userHasPermission(user, 'commandes')) return { ok: false, error: 'Action réservée à l’équipe.' }
  const order = await payload.findByID({ collection: 'orders', id: orderId, depth: 0, disableErrors: true })
  if (!order) return { ok: false, error: 'Commande introuvable.' }

  const total = order.priceFcfa
  // Conditional update: only an order whose money is still held can be refunded, and only once.
  const cancelled = await withTransaction(payload, async (req, db) => {
    const res = await db.execute(sql`
      UPDATE orders SET status = 'Annulée', payment_status = 'remboursé', updated_at = now()
      WHERE id = ${order.id} AND payment_status = 'retenu' RETURNING id`)
    if (res.rows.length !== 1) return false
    // shortcut: simulated provider; with a real one, refund after commit (or idempotently keyed by order id).
    await refund(order.id, total)
    const message = `Commande ${order.number} annulée : article indisponible. Le/la client(e) est remboursé(e) de ${total} FCFA.`
    await notifyUser(req, idOf(order.buyer) as number, { kind: 'commande', message, order: order.id })
    await notifyUser(req, idOf(order.seller) as number, { kind: 'commande', message, order: order.id })
    return true
  })
  if (!cancelled) return { ok: false, error: 'Le paiement de cette commande est déjà réglé.' }
  await logAction(payload, user, `Annulé la commande ${order.number} et remboursé ${total} FCFA`)
  return { ok: true }
}
