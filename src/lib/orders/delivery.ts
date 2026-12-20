import { sql } from '@payloadcms/db-postgres'
import type { Payload } from 'payload'

import { notifyUser } from '@/lib/notify'
import { withTransaction } from '@/lib/transaction'
import type { User } from '@/payload-types'

const idOf = (v: unknown) => (v && typeof v === 'object' && 'id' in v ? v.id : v)

// "Livraison envoyée": only the order's seller, only once. Starts the buyer return timeline (6 h / 4 h / 48 h).
export async function markDeliverySentAs(
  payload: Payload,
  user: User | null,
  orderId: number,
  now = new Date(),
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!user) return { ok: false, error: 'Connectez-vous.' }
  const order = await payload.findByID({ collection: 'orders', id: orderId, depth: 0, disableErrors: true })
  // Same answer for "missing" and "not yours", so order ids cannot be probed.
  if (!order || idOf(order.seller) !== user.id) return { ok: false, error: 'Commande introuvable.' }
  if (order.deliverySentAt || order.status !== 'Payée') return { ok: false, error: 'La livraison est déjà signalée.' }

  // Conditional update of these columns only: a cancellation made at the same instant is never overwritten.
  const sent = await withTransaction(payload, async (req, db) => {
    const res = await db.execute(sql`
      UPDATE orders SET status = 'Remise au livreur', delivery_sent_at = ${now.toISOString()}, updated_at = now()
      WHERE id = ${order.id} AND status = 'Payée' AND payment_status = 'retenu' AND delivery_sent_at IS NULL RETURNING id`)
    if (res.rows.length !== 1) return false
    await notifyUser(req, idOf(order.buyer) as number, {
      kind: 'commande',
      message: `Votre commande ${order.number} a été remise au livreur.`,
      link: `/compte/acheteur/commandes/${order.id}`,
      order: order.id,
    })
    return true
  })
  return sent ? { ok: true } : { ok: false, error: 'Cette commande a déjà été envoyée ou annulée.' }
}
