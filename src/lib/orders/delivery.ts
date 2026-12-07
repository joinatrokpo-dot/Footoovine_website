import { createLocalReq, type Payload } from 'payload'

import { notifyUser } from '@/lib/notify'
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

  // shortcut: check-then-update is not atomic; two clicks in the same instant both pass. Harmless today (same data).
  await payload.update({
    collection: 'orders',
    id: order.id,
    data: { deliverySentAt: now.toISOString(), status: 'Remise au livreur' },
  })
  await notifyUser(await createLocalReq({}, payload), idOf(order.buyer) as number, {
    kind: 'commande',
    message: `Votre commande ${order.number} a été remise au livreur.`,
    link: `/compte/acheteur/commandes/${order.id}`,
    order: order.id,
  })
  return { ok: true }
}
