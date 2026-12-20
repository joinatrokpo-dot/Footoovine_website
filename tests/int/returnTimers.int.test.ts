import type { Payload } from 'payload'
import { afterAll, beforeEach, describe, expect, it } from 'vitest'

import { processReturnTimers } from '@/jobs/processReturnTimers'
import { markDeliverySentAs } from '@/lib/orders/delivery'
import { placeOrderAs } from '@/lib/orders/placeOrder'

import { createArticle, publishArticle } from '../helpers/articles'
import { getTestPayload, resetCollections } from '../helpers/payload'
import { makeUsers } from '../helpers/users'

let payload: Payload

const at = (s: string, day = 7) => new Date(`2026-12-${String(day).padStart(2, '0')}T${s}:00Z`)
const delivery = { fullName: 'Awa Dossou', phone: '+229 97 00 00 00', address: 'Haie Vive, Cotonou' }

// An order sent by its seller on Dec 7 at 10:00.
async function sentOrder() {
  const { member, payable, adminWith } = await makeUsers(payload)
  const admin = await adminWith('art@test.bj', ['articles'])
  const vendeur = await payable('v@test.bj')
  const acheteur = await member('a@test.bj')
  const article = await publishArticle(payload, await createArticle(payload, vendeur), vendeur, admin)
  const res = await placeOrderAs(payload, acheteur, { articleIds: [String(article.id)], delivery })
  if (!res.ok) throw new Error(res.error)
  const orderId = Number(res.orders[0].id)
  const sent = await markDeliverySentAs(payload, vendeur, orderId, at('10:00'))
  if (!sent.ok) throw new Error(sent.error)
  return { member, vendeur, acheteur, orderId }
}

const returnNotices = async (userId: number) =>
  (
    await payload.find({
      collection: 'notifications',
      where: { and: [{ recipient: { equals: userId } }, { kind: { in: ['retour_colis', 'rappel_retour'] } }] },
      sort: 'createdAt',
      limit: 100,
    })
  ).docs

describe('Livraison envoyée et retour acheteur', () => {
  beforeEach(async () => {
    payload ??= await getTestPayload()
    await resetCollections(payload, ['media', 'users'])
  })
  afterAll(async () => payload?.destroy())

  it('« Livraison envoyée » : commande remise au livreur, une seule fois', async () => {
    const { vendeur, orderId } = await sentOrder()
    const order = await payload.findByID({ collection: 'orders', id: orderId })
    expect(order.status).toBe('Remise au livreur')
    expect(order.deliverySentAt).toBe(at('10:00').toISOString())
    expect((await markDeliverySentAs(payload, vendeur, orderId)).ok).toBe(false)
  })

  it('« Livraison envoyée » par un autre utilisateur est refusé', async () => {
    const { member, acheteur, orderId } = await sentOrder()
    const autre = await member('autre@test.bj')
    expect((await markDeliverySentAs(payload, autre, orderId)).ok).toBe(false)
    expect((await markDeliverySentAs(payload, acheteur, orderId)).ok).toBe(false)
    expect((await markDeliverySentAs(payload, null, orderId)).ok).toBe(false)
  })

  it('pas de notification avant 6 h', async () => {
    const { acheteur } = await sentOrder()
    expect(await processReturnTimers(payload, at('15:59'))).toMatchObject({ notices: 0, reminders: 0 })
    expect(await returnNotices(acheteur.id)).toHaveLength(0)
  })

  it('1re notification à 6 h, avec le lien vers la commande', async () => {
    const { acheteur, orderId } = await sentOrder()
    expect(await processReturnTimers(payload, at('16:00'))).toMatchObject({ notices: 1, reminders: 0 })
    const [notice] = await returnNotices(acheteur.id)
    expect(notice.kind).toBe('retour_colis')
    expect(notice.link).toContain(String(orderId))
    expect((await payload.findByID({ collection: 'orders', id: orderId })).firstNoticeAt).toBe(at('16:00').toISOString())
  })

  it('rappel 4 h après la 1re notification, pas avant', async () => {
    const { acheteur } = await sentOrder()
    await processReturnTimers(payload, at('16:00'))
    expect(await processReturnTimers(payload, at('19:59'))).toMatchObject({ reminders: 0 })
    expect(await processReturnTimers(payload, at('20:00'))).toMatchObject({ reminders: 1 })
    expect((await returnNotices(acheteur.id)).map((n) => n.kind)).toEqual(['retour_colis', 'rappel_retour'])
  })

  it('rattrapage : tâche arrêtée 12 h, un seul rappel', async () => {
    const { acheteur } = await sentOrder()
    await processReturnTimers(payload, at('16:00'))
    expect(await processReturnTimers(payload, at('04:00', 8))).toMatchObject({ reminders: 1 })
    expect(await processReturnTimers(payload, at('04:15', 8))).toMatchObject({ reminders: 0 })
    expect(await returnNotices(acheteur.id)).toHaveLength(2)
  })

  it("plus de rappel une fois que l'acheteur a répondu", async () => {
    const { acheteur, orderId } = await sentOrder()
    await processReturnTimers(payload, at('16:00'))
    await payload.update({ collection: 'orders', id: orderId, data: { buyerReturnChoice: 'ok' } })
    expect(await processReturnTimers(payload, at('20:00'))).toMatchObject({ reminders: 0 })
    expect(await returnNotices(acheteur.id)).toHaveLength(1)
  })
})
