import type { Payload } from 'payload'
import { afterAll, beforeEach, describe, expect, it } from 'vitest'

import { respondToDeliveryAs } from '@/lib/orders/buyerReturn'
import { cancelUnavailableOrderAs } from '@/lib/orders/cancel'
import { markDeliverySentAs } from '@/lib/orders/delivery'
import { placeOrderAs } from '@/lib/orders/placeOrder'

import { createArticle, publishArticle } from '../helpers/articles'
import { getTestPayload, resetCollections } from '../helpers/payload'
import { makeUsers } from '../helpers/users'

let payload: Payload

const delivery = { fullName: 'Awa Dossou', phone: '+229 97 00 00 00', address: 'Haie Vive, Cotonou' }

// A paid 5 000 FCFA order.
async function paidOrder() {
  const { member, payable, adminWith } = await makeUsers(payload)
  const admin = await adminWith('art@test.bj', ['articles'])
  const gestion = await adminWith('cmd@test.bj', ['commandes'])
  const vendeur = await payable('v@test.bj')
  const acheteur = await member('a@test.bj')
  const article = await publishArticle(payload, await createArticle(payload, vendeur), vendeur, admin)
  const res = await placeOrderAs(payload, acheteur, { articleIds: [String(article.id)], delivery })
  if (!res.ok) throw new Error(res.error)
  return { admin, gestion, vendeur, acheteur, orderId: Number(res.orders[0].id) }
}

const messages = async (userId: number) =>
  (await payload.find({ collection: 'notifications', where: { recipient: { equals: userId } } })).docs.map(
    (n) => n.message,
  )

describe('Article indisponible : annulation et remboursement', () => {
  beforeEach(async () => {
    payload ??= await getTestPayload()
    await resetCollections(payload, ['media', 'users'])
  })
  afterAll(async () => payload?.destroy())

  // Delivery is negotiated off the site: a fee left on an old order is never refunded by Footoovine.
  it.each([
    ['5 000', 0, '5000 FCFA'],
    ['5 000 (ancienne commande avec livraison)', 1000, '5000 FCFA'],
  ])('remboursement de %s (sans frais de livraison), acheteur et vendeur prévenus', async (_, deliveryFeeFcfa, amount) => {
    const { gestion, vendeur, acheteur, orderId } = await paidOrder()
    await payload.update({ collection: 'orders', id: orderId, data: { deliveryFeeFcfa } })
    expect(await cancelUnavailableOrderAs(payload, gestion, orderId)).toEqual({ ok: true })
    expect(await payload.findByID({ collection: 'orders', id: orderId })).toMatchObject({
      status: 'Annulée',
      paymentStatus: 'remboursé',
    })
    for (const id of [acheteur.id, vendeur.id]) {
      expect((await messages(id)).some((m) => m.includes('annulée') && m.includes(amount))).toBe(true)
    }
    expect((await cancelUnavailableOrderAs(payload, gestion, orderId)).ok).toBe(false)
  })

  it('membre ou admin sans la permission « commandes » refusé', async () => {
    const { admin, vendeur, acheteur, orderId } = await paidOrder()
    for (const user of [admin, vendeur, acheteur, null]) {
      expect((await cancelUnavailableOrderAs(payload, user, orderId)).ok).toBe(false)
    }
    expect((await payload.findByID({ collection: 'orders', id: orderId })).paymentStatus).toBe('retenu')
  })

  it('après reversement → refusé', async () => {
    const { gestion, vendeur, acheteur, orderId } = await paidOrder()
    await markDeliverySentAs(payload, vendeur, orderId)
    await respondToDeliveryAs(payload, acheteur, orderId, 'ok')
    expect((await cancelUnavailableOrderAs(payload, gestion, orderId)).ok).toBe(false)
    expect((await payload.findByID({ collection: 'orders', id: orderId })).paymentStatus).toBe('reversé')
  })

  it('annulée à l’instant où la vendeuse signale l’envoi → reste annulée et remboursée', async () => {
    const { gestion, vendeur, orderId } = await paidOrder()
    const racing = new Proxy(payload, {
      get(target, key) {
        const value = Reflect.get(target, key)
        if (key !== 'findByID') return typeof value === 'function' ? value.bind(target) : value
        return async (args: Parameters<Payload['findByID']>[0]) => {
          const doc = await target.findByID(args)
          await cancelUnavailableOrderAs(payload, gestion, orderId)
          return doc
        }
      },
    })
    expect((await markDeliverySentAs(racing, vendeur, orderId)).ok).toBe(false)
    const order = await payload.findByID({ collection: 'orders', id: orderId, depth: 0 })
    expect(order).toMatchObject({ status: 'Annulée', paymentStatus: 'remboursé' })
    expect(order.deliverySentAt).toBeFalsy()
  })
})
