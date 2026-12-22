import type { Payload } from 'payload'
import sharp from 'sharp'
import { afterAll, beforeEach, describe, expect, it } from 'vitest'

import { registerWith, updatePayoutDetailsAs } from '@/lib/account'
import { login } from '@/lib/actions/auth'
import {
  markReportHandledAs,
  reviewSubmissionAs,
  updateSettingsAs,
  upsertCategoryAs,
} from '@/lib/admin'
import {
  getAdminFinanceAs,
  getAdminOrdersAs,
  getPendingSubmissionsAs,
  getSellerReportsAs,
} from '@/lib/data/admin'
import { getMyOrdersAs } from '@/lib/data/buyer'
import { getArticleWith, getCatalogArticlesWith, getCategoriesWith, getSitemapArticlesWith } from '@/lib/data/catalog'
import { getMyEarningsAs, getMySalesAs, getMySubmissionsAs } from '@/lib/data/seller'
import { respondToDeliveryAs } from '@/lib/orders/buyerReturn'
import { markDeliverySentAs } from '@/lib/orders/delivery'
import { placeOrderAs } from '@/lib/orders/placeOrder'
import { reportSellerAs } from '@/lib/reports'
import { submitArticleAs, submitFinalListingAs } from '@/lib/seller'
import type { Article, User } from '@/payload-types'

import { createArticle, publishArticle } from '../helpers/articles'
import { getTestPayload, resetCollections } from '../helpers/payload'
import { makeUsers } from '../helpers/users'

let payload: Payload

const PASSWORD = 'motdepasse-test-123'
const delivery = {
  fullName: 'Awa Dossou',
  phone: '+229 97 00 00 00',
  address: 'Haie Vive, Cotonou',
}

async function setup() {
  const { chef, member, adminWith, seller } = await makeUsers(payload)
  const admin = await adminWith('art@test.bj', ['articles'])
  const vendeur = await seller('v@test.bj')
  const acheteur = await member('a@test.bj')
  const publish = async (data: Partial<Article>) =>
    publishArticle(payload, await createArticle(payload, vendeur, data), vendeur, admin)
  return { chef, member, admin, adminWith, vendeur, acheteur, publish }
}

async function photoForm(fields: Record<string, string>) {
  const png = await sharp({ create: { width: 4, height: 4, channels: 3, background: '#7C3AED' } })
    .png()
    .toBuffer()
  const form = new FormData()
  for (const [k, v] of Object.entries(fields)) form.set(k, v)
  form.append('photos', new File([new Uint8Array(png)], 'photo.png', { type: 'image/png' }))
  return form
}

describe('Fonctions serveur pour le front', () => {
  beforeEach(async () => {
    payload ??= await getTestPayload()
    await resetCollections(payload, ['seller-reports', 'media', 'users'])
  })
  afterAll(async () => payload?.destroy())

  it('catalogue : filtre « Neuf », prix 4 000–6 000, tri prix ↑, recherche', async () => {
    const { publish } = await setup()
    await publish({ title: 'Sac neuf', condition: 'Neuf', priceFcfa: 4500 })
    await publish({ title: 'Montre neuve', condition: 'Neuf', priceFcfa: 7000 })
    await publish({ title: 'Chemise portée', condition: 'Seconde vie', priceFcfa: 5000 })
    await publish({ title: 'Foulard neuf', condition: 'Neuf', priceFcfa: 4000 })
    const found = await getCatalogArticlesWith(payload, {
      condition: 'Neuf',
      minPrice: 4000,
      maxPrice: 6000,
      sort: 'prix_asc',
    })
    expect(found.map((a) => a.title)).toEqual(['Foulard neuf', 'Sac neuf'])
    expect(found[0]).toMatchObject({ category: 'Autres vêtements', priceFcfa: 4000 })
    expect(found[0].image).toMatch(/photo/)
    expect(found[0].photos).toEqual([found[0].image])
    expect(
      (await getCatalogArticlesWith(payload, { query: 'CHEMISE' })).map((a) => a.title),
    ).toEqual(['Chemise portée'])
    expect(await getCatalogArticlesWith(payload, { category: 'Livres' })).toHaveLength(0)
    expect((await getCategoriesWith(payload)).find((c) => c.name === 'Autres vêtements')).toMatchObject({
      id: expect.stringMatching(/^\d+$/),
    })
  })

  it('getArticle : article non publié → null', async () => {
    const { vendeur, publish } = await setup()
    const pending = await createArticle(payload, vendeur)
    expect(await getArticleWith(payload, String(pending.id))).toBeNull()
    const published = await publish({})
    expect((await getArticleWith(payload, String(published.id)))?.title).toBe('Chemise en lin')
    expect((await getSitemapArticlesWith(payload)).map((a) => a.id)).toEqual([String(published.id)])
  })

  it('getMySubmissions ne renvoie que les miennes', async () => {
    const { member, vendeur } = await setup()
    const autre = await member('autre@test.bj')
    await createArticle(payload, vendeur, { title: 'À moi' })
    await createArticle(payload, autre, { title: 'À l’autre' })
    expect((await getMySubmissionsAs(payload, vendeur)).map((s) => s.title)).toEqual(['À moi'])
    expect(await getMySubmissionsAs(payload, null)).toEqual([])
  })

  it('un membre ne peut ni valider un article ni changer les réglages', async () => {
    const { vendeur, acheteur, admin } = await setup()
    const article = await createArticle(payload, vendeur)
    expect((await reviewSubmissionAs(payload, acheteur, article.id, 'accepter')).ok).toBe(false)
    expect((await reviewSubmissionAs(payload, vendeur, article.id, 'accepter')).ok).toBe(false)
    expect((await updateSettingsAs(payload, acheteur, { commissionRate: 10 })).ok).toBe(false)
    // An admin with only the 'articles' permission cannot change the settings either.
    expect((await updateSettingsAs(payload, admin, { commissionRate: 10 })).ok).toBe(false)
    expect((await payload.findGlobal({ slug: 'settings' })).commissionRate).toBe(30)
    await expect(getAdminFinanceAs(payload, admin)).rejects.toThrow()
    await expect(getPendingSubmissionsAs(payload, acheteur)).rejects.toThrow()
  })

  it('dépôt, double validation et complément via les fonctions du front', async () => {
    const { vendeur, admin } = await setup()
    const fields = {
      title: 'Robe lilas',
      category: 'Autres vêtements',
      priceFcfa: '6500',
      condition: 'Seconde vie',
      size: 'S',
      audience: 'Femme',
      description: 'Robe fluide.',
    }
    const created = await submitArticleAs(payload, vendeur, await photoForm(fields))
    if (!created.ok) throw new Error(created.error)
    expect(
      (
        await submitArticleAs(
          payload,
          vendeur,
          await photoForm({ ...fields, category: 'Inconnue' }),
        )
      ).ok,
    ).toBe(false)
    expect((await submitArticleAs(payload, null, await photoForm(fields))).ok).toBe(false)

    const [pending] = await getPendingSubmissionsAs(payload, admin)
    expect(pending).toMatchObject({
      title: 'Robe lilas',
      reviewStage: 'initiale',
      status: 'En attente de validation',
    })
    expect((await reviewSubmissionAs(payload, admin, created.id, 'complement')).ok).toBe(false)
    expect(
      await reviewSubmissionAs(payload, admin, created.id, 'complement', 'Photo du dos ?'),
    ).toEqual({ ok: true })
    expect(await reviewSubmissionAs(payload, admin, created.id, 'publier')).toMatchObject({
      ok: false,
    })
    expect(await reviewSubmissionAs(payload, admin, created.id, 'accepter')).toEqual({ ok: true })

    const final = new FormData()
    final.set('description', 'Annonce finale, photo du dos ajoutée.')
    expect((await submitFinalListingAs(payload, vendeur, created.id, final)).ok).toBe(true)
    // Publication waits for the seller's identity to be checked.
    expect((await reviewSubmissionAs(payload, admin, created.id, 'publier')).ok).toBe(false)
    await payload.update({ collection: 'users', id: vendeur.id, data: { identityStatus: 'vérifiée' } })
    expect(await reviewSubmissionAs(payload, admin, created.id, 'publier')).toEqual({ ok: true })
    expect((await getArticleWith(payload, created.id))?.description).toBe(
      'Annonce finale, photo du dos ajoutée.',
    )
  })

  it('une membre de l’équipe qui vend aussi : son annonce finale repart en seconde validation', async () => {
    const { admin, vendeur } = await setup()
    // A seller who also has the 'articles' permission, like a team member selling her own clothes.
    const equipiere = await payload.update({
      collection: 'users',
      id: vendeur.id,
      data: { roles: ['membre', 'admin'], adminPermissions: ['articles'] },
      overrideAccess: true,
    })
    const fields = { title: 'Jupe', category: 'Autres vêtements', priceFcfa: '4000', condition: 'Neuf', size: 'M', audience: 'Femme', description: '' }
    const created = await submitArticleAs(payload, equipiere, await photoForm(fields))
    if (!created.ok) throw new Error(created.error)
    expect(await reviewSubmissionAs(payload, admin, created.id, 'accepter')).toEqual({ ok: true })
    const final = new FormData()
    final.set('description', 'Annonce finale.')
    expect((await submitFinalListingAs(payload, equipiere, created.id, final)).ok).toBe(true)
    expect(await payload.findByID({ collection: 'articles', id: created.id, depth: 0 })).toMatchObject({
      status: 'En attente de validation',
      reviewStage: 'finale',
      description: 'Annonce finale.',
    })
  })

  it('« Pour qui » est demandé pour les catégories à taille, la description est facultative', async () => {
    const { vendeur } = await setup()
    const base = { title: 'Pagne', priceFcfa: '4000', condition: 'Neuf', size: 'M', description: '' }
    const noAudience = await submitArticleAs(payload, vendeur, await photoForm({ ...base, category: 'Autres vêtements' }))
    expect(noAudience).toMatchObject({ ok: false })
    const wrong = await submitArticleAs(
      payload,
      vendeur,
      await photoForm({ ...base, category: 'Autres vêtements', audience: 'Chat' }),
    )
    expect(wrong).toMatchObject({ ok: false })
    expect(
      (await submitArticleAs(payload, vendeur, await photoForm({ ...base, category: 'Autres vêtements', audience: 'Enfant' }))).ok,
    ).toBe(true)
    // No size in this category: neither the audience nor the description is needed.
    const sac = await submitArticleAs(payload, vendeur, await photoForm({ ...base, category: 'Accessoires', size: '' }))
    if (!sac.ok) throw new Error(sac.error)
    const saved = await payload.findByID({ collection: 'articles', id: Number(sac.id), overrideAccess: true })
    expect(saved.audience ?? null).toBeNull()
  })

  it('le filtre « Pour qui » range les articles Mixte avec Femme et Homme', async () => {
    const { publish } = await setup()
    await publish({ title: 'Robe', audience: 'Femme' })
    await publish({ title: 'Chemise', audience: 'Homme' })
    await publish({ title: 'Body', audience: 'Enfant' })
    await publish({ title: 'Sac', audience: 'Mixte' })
    await publish({ title: 'Sans public' })
    const titles = async (audience: 'Femme' | 'Homme' | 'Enfant' | 'Tout') =>
      (await getCatalogArticlesWith(payload, { audience })).map((a) => a.title).sort()
    expect(await titles('Femme')).toEqual(['Robe', 'Sac'])
    expect(await titles('Homme')).toEqual(['Chemise', 'Sac'])
    expect(await titles('Enfant')).toEqual(['Body'])
    expect(await titles('Tout')).toHaveLength(5)
  })

  it('ventes, commandes, gains et finances (commission 30 %)', async () => {
    const { adminWith, vendeur, acheteur, publish } = await setup()
    const finance = await adminWith('fin@test.bj', ['reversements', 'commandes'])
    const a = await publish({ priceFcfa: 5000 })
    const b = await publish({ title: 'Jean', priceFcfa: 6000 })
    const res = await placeOrderAs(payload, acheteur, { articleIds: [String(a.id)], delivery })
    const res2 = await placeOrderAs(payload, acheteur, { articleIds: [String(b.id)], delivery })
    if (!res.ok || !res2.ok) throw new Error('commande')
    const orderId = Number(res.orders[0].id)
    await payload.update({ collection: 'users', id: vendeur.id, data: { payoutMobileMoney: '+229 97 00 00 00' } })
    await markDeliverySentAs(payload, vendeur, orderId)
    await respondToDeliveryAs(payload, acheteur, orderId, 'ok')

    expect((await getMySalesAs(payload, vendeur)).map((o) => o.buyerName)).toEqual([
      'Awa Dossou',
      'Awa Dossou',
    ])
    expect(JSON.stringify(await getMySalesAs(payload, vendeur))).not.toContain('Haie Vive')
    expect((await getMyOrdersAs(payload, acheteur)).map((o) => o.payoutStatus).sort()).toEqual([
      'En attente du retour',
      'Reversement déclenché',
    ])
    expect(await getMyOrdersAs(payload, vendeur)).toEqual([])
    expect(await getMyEarningsAs(payload, vendeur)).toMatchObject({
      pendingFcfa: 4200,
      paidFcfa: 3500,
    })
    expect(await getAdminFinanceAs(payload, finance)).toEqual({
      salesFcfa: 11000,
      commissionsFcfa: 3300,
      refundsFcfa: 0,
      toPayFcfa: 7700, // nothing sent by the team yet
      paidFcfa: 0,
    })
    const [toShip] = await getAdminOrdersAs(payload, finance, 'a_remettre')
    expect(toShip).toMatchObject({
      buyerPhone: expect.stringMatching(/^\+?\d/),
      deliveryAddress: expect.stringContaining('Haie Vive'),
      createdAt: expect.any(String),
    })
    expect(toShip.deliverySentAt).toBeUndefined()
    await expect(getAdminOrdersAs(payload, vendeur)).rejects.toThrow()
    expect((await getAdminOrdersAs(payload, finance)).filter((o) => o.deliverySentAt)).toHaveLength(1)
  })

  it('catégories et signalements gérés par l’admin', async () => {
    const { chef, admin, acheteur, publish } = await setup()
    await payload.delete({ collection: 'categories', where: { name: { equals: 'Jouets' } } })
    expect((await upsertCategoryAs(payload, admin, { name: 'Jouets', hasSize: false })).ok).toBe(
      false,
    )
    expect(await upsertCategoryAs(payload, chef, { name: 'Jouets', hasSize: false })).toEqual({
      ok: true,
    })
    expect((await getCategoriesWith(payload)).some((c) => c.name === 'Jouets')).toBe(true)
    // Categories are not reset between tests: remove it so the seeded list stays intact.
    await payload.delete({ collection: 'categories', where: { name: { equals: 'Jouets' } } })

    const article = await publish({})
    await reportSellerAs(payload, acheteur, {
      articleId: String(article.id),
      reason: 'Prix abusif',
    })
    const [report] = await getSellerReportsAs(payload, admin)
    expect(report).toMatchObject({ reason: 'Prix abusif', status: 'ouvert' })
    expect((await markReportHandledAs(payload, acheteur, report.id)).ok).toBe(false)
    expect(await markReportHandledAs(payload, admin, report.id)).toEqual({ ok: true })
  })

  it('inscription : membre simple, e-mail unique ; connexion sans indice sur l’e-mail', async () => {
    await makeUsers(payload)
    const input = {
      firstName: 'Awa',
      lastName: 'Dossou',
      email: 'Awa@Test.bj',
      phone: '+229 97 00 00 00',
      password: PASSWORD,
    }
    expect((await registerWith(payload, input)).ok).toBe(true)
    const [user] = (
      await payload.find({ collection: 'users', where: { email: { equals: 'awa@test.bj' } } })
    ).docs
    expect(user.roles).toEqual(['membre'])
    expect((await registerWith(payload, input)).ok).toBe(false)
    expect(
      (await registerWith(payload, { ...input, email: 'b@test.bj', password: 'court' })).ok,
    ).toBe(false)

    const wrong = await login({ email: 'awa@test.bj', password: 'mauvais-mot-de-passe' })
    const unknown = await login({ email: 'personne@test.bj', password: 'mauvais-mot-de-passe' })
    expect(wrong).toEqual({ ok: false, error: 'E-mail ou mot de passe incorrect.' })
    expect(unknown).toEqual(wrong)
  })

  it('numéro Mobile Money : mot de passe revérifié, lisible par son propriétaire seulement', async () => {
    const { vendeur, acheteur } = await setup()
    const read = async (id: number, user: User) =>
      (await payload.findByID({ collection: 'users', id, user, overrideAccess: false }))
        .payoutMobileMoney
    const bad = await updatePayoutDetailsAs(payload, vendeur, {
      mobileMoneyNumber: '+229 96 11 22 33',
      currentPassword: 'faux',
    })
    expect(bad).toEqual({ ok: false, error: 'Mot de passe incorrect.' })
    expect(await read(vendeur.id, vendeur)).toBeFalsy()
    const good = await updatePayoutDetailsAs(payload, vendeur, {
      mobileMoneyNumber: '+229 96 11 22 33',
      currentPassword: PASSWORD,
    })
    expect(good).toEqual({ ok: true })
    expect(await read(vendeur.id, vendeur)).toBe('+229 96 11 22 33')
    await expect(read(vendeur.id, acheteur)).rejects.toThrow()
    // A member cannot set it through the plain account update either.
    await payload.update({
      collection: 'users',
      id: acheteur.id,
      data: { payoutMobileMoney: '+229 90 00 00 00' },
      user: acheteur,
      overrideAccess: false,
    })
    expect(await read(acheteur.id, acheteur)).toBeFalsy()
  })
})
