import type { Payload } from 'payload'
import { afterAll, afterEach, beforeEach, describe, expect, it } from 'vitest'

import { placeOrderAs } from '@/lib/orders/placeOrder'
import type { User } from '@/payload-types'

import { createArticle, publishArticle } from '../helpers/articles'
import { getTestPayload, resetCollections } from '../helpers/payload'
import { makeUsers } from '../helpers/users'

let payload: Payload

const delivery = { fullName: 'Awa Dossou', phone: '+229 97 00 00 00', address: 'Quartier Haie Vive, Cotonou' }

async function setup() {
  const { member, adminWith } = await makeUsers(payload)
  const admin = await adminWith('art@test.bj', ['articles'])
  const vendeur = await member('v@test.bj')
  const acheteur = await member('a@test.bj')
  const published = async (seller: User, priceFcfa = 5000, title = 'Chemise') =>
    publishArticle(payload, await createArticle(payload, seller, { priceFcfa, title }), seller, admin)
  return { admin, member, vendeur, acheteur, published }
}

const orderOf = (id: string) => payload.findByID({ collection: 'orders', id: Number(id) })

describe('Passage de commande', () => {
  beforeEach(async () => {
    payload ??= await getTestPayload()
    await resetCollections(payload, ['media', 'users'])
  })
  afterEach(async () => {
    await payload.updateGlobal({ slug: 'settings', data: { commissionRate: 30 } })
  })
  afterAll(async () => payload?.destroy())

  it('récapitulatif : prix, livraison et commission figés sur la commande, article vendu, paiement retenu', async () => {
    const { vendeur, acheteur, published } = await setup()
    const article = await published(vendeur)
    const res = await placeOrderAs(payload, acheteur, { articleIds: [String(article.id)], delivery })
    if (!res.ok) throw new Error(res.error)
    const order = await orderOf(res.orders[0].id)
    expect(order).toMatchObject({
      priceFcfa: 5000,
      deliveryFeeFcfa: 0,
      commissionRate: 30,
      commissionFcfa: 1500,
      sellerShareFcfa: 3500,
      status: 'Payée',
      paymentStatus: 'retenu',
      payoutStatus: 'En attente du retour',
    })
    expect(order.number).toMatch(/^CMD-\d{4}-\d{3,}$/)
    expect(order.paymentReference).toBeTruthy()
    expect(res.orders[0]).toMatchObject({ priceFcfa: 5000, deliveryFeeFcfa: 0, articleTitle: 'Chemise' })
    expect((await payload.findByID({ collection: 'articles', id: article.id })).sold).toBe(true)
  })

  it('taux figé : changer la commission ensuite ne change pas la commande', async () => {
    const { vendeur, acheteur, published } = await setup()
    const article = await published(vendeur)
    const res = await placeOrderAs(payload, acheteur, { articleIds: [String(article.id)], delivery })
    if (!res.ok) throw new Error(res.error)
    await payload.updateGlobal({ slug: 'settings', data: { commissionRate: 25 } })
    expect(await orderOf(res.orders[0].id)).toMatchObject({ commissionFcfa: 1500, sellerShareFcfa: 3500 })
  })

  it('compte de l’équipe → commande refusée, article toujours en vente', async () => {
    const { admin, vendeur, published } = await setup()
    const article = await published(vendeur)
    expect((await placeOrderAs(payload, admin, { articleIds: [String(article.id)], delivery })).ok).toBe(false)
    expect((await payload.findByID({ collection: 'articles', id: article.id })).sold).toBe(false)
  })

  it('achat concurrent : une seule commande réussit', async () => {
    const { member, vendeur, acheteur, published } = await setup()
    const autre = await member('b@test.bj')
    const article = await published(vendeur)
    const results = await Promise.all(
      [acheteur, autre].map((u) => placeOrderAs(payload, u, { articleIds: [String(article.id)], delivery })),
    )
    expect(results.filter((r) => r.ok)).toHaveLength(1)
    const failed = results.find((r) => !r.ok)
    expect(failed && !failed.ok && failed.error).toContain('Article plus disponible')
    expect((await payload.find({ collection: 'orders' })).totalDocs).toBe(1)
  })

  it('un article indisponible annule tout le panier', async () => {
    const { vendeur, acheteur, published } = await setup()
    const ok = await published(vendeur, 4000, 'Robe')
    const vendu = await published(vendeur, 5000, 'Sac')
    await payload.update({ collection: 'articles', id: vendu.id, data: { sold: true } })
    const res = await placeOrderAs(payload, acheteur, { articleIds: [String(ok.id), String(vendu.id)], delivery })
    expect(res).toEqual({ ok: false, error: 'Article plus disponible : Sac' })
    expect((await payload.findByID({ collection: 'articles', id: ok.id })).sold).toBe(false)
    expect((await payload.find({ collection: 'orders' })).totalDocs).toBe(0)
  })

  it('deux vendeurs : une commande chacun, même checkoutId ; même vendeur : une seule commande', async () => {
    const { member, vendeur, acheteur, published } = await setup()
    const vendeur2 = await member('v2@test.bj')
    const a1 = await published(vendeur, 4000)
    const a2 = await published(vendeur, 3000)
    const b = await published(vendeur2, 6500)
    const res = await placeOrderAs(payload, acheteur, { articleIds: [a1, a2, b].map((a) => String(a.id)), delivery })
    if (!res.ok) throw new Error(res.error)
    const orders = await Promise.all(res.orders.map((o) => orderOf(o.id)))
    expect(orders).toHaveLength(2)
    expect(new Set(orders.map((o) => o.checkoutId)).size).toBe(1)
    expect(orders.map((o) => o.priceFcfa).sort()).toEqual([6500, 7000])
    expect(orders.every((o) => o.deliveryFeeFcfa === 0)).toBe(true)
  })

  it("le vendeur voit sa commande sans le téléphone ni l'adresse de l'acheteur", async () => {
    const { member, vendeur, acheteur, published } = await setup()
    const curieux = await member('c@test.bj')
    const article = await published(vendeur)
    const res = await placeOrderAs(payload, acheteur, { articleIds: [String(article.id)], delivery })
    if (!res.ok) throw new Error(res.error)
    const read = (user: User) =>
      payload.findByID({ collection: 'orders', id: Number(res.orders[0].id), user, overrideAccess: false })
    const vue = await read(vendeur)
    expect(vue.delivery?.address).toBeUndefined()
    expect(vue.delivery?.phone).toBeUndefined()
    expect((await read(acheteur)).delivery?.address).toBe(delivery.address)
    await expect(read(curieux)).rejects.toThrow()
    await expect(
      payload.update({ collection: 'orders', id: vue.id, data: { status: 'Livrée' }, user: acheteur, overrideAccess: false }),
    ).rejects.toThrow()
  })

  it('refusé sans session, sans téléphone ou sans article', async () => {
    const { vendeur, acheteur, published } = await setup()
    const article = await published(vendeur)
    const articleIds = [String(article.id)]
    expect((await placeOrderAs(payload, null, { articleIds, delivery })).ok).toBe(false)
    expect((await placeOrderAs(payload, acheteur, { articleIds, delivery: { ...delivery, phone: 'abc' } })).ok).toBe(false)
    expect((await placeOrderAs(payload, acheteur, { articleIds: [], delivery })).ok).toBe(false)
    expect((await payload.findByID({ collection: 'articles', id: article.id })).sold).toBe(false)
  })
})
