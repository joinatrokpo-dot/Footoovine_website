import type { Payload } from 'payload'
import { afterAll, beforeEach, describe, expect, it } from 'vitest'

import { createArticle, publishArticle } from '../helpers/articles'
import { getTestPayload, resetCollections } from '../helpers/payload'
import { makeUsers } from '../helpers/users'

let payload: Payload

const notificationsOf = async (userId: number) =>
  (await payload.find({ collection: 'notifications', where: { recipient: { equals: userId } }, limit: 100 })).docs

describe('Articles et double validation', () => {
  beforeEach(async () => {
    payload ??= await getTestPayload()
    await resetCollections(payload, ['notifications', 'articles', 'media', 'users'])
  })
  afterAll(async () => payload?.destroy())

  it('à la création : en attente, étape initiale, vendeur = auteur, admins « articles » prévenus', async () => {
    const { member, adminWith } = await makeUsers(payload)
    const vendeur = await member('v@test.bj')
    const autre = await member('autre@test.bj')
    const admin = await adminWith('art@test.bj', ['articles'])
    const a = await createArticle(payload, vendeur, { seller: autre.id, status: 'Publié', sold: true })
    expect(a.status).toBe('En attente de validation')
    expect(a.reviewStage).toBe('initiale')
    expect(a.sold).toBe(false)
    expect(typeof a.seller === 'object' ? a.seller?.id : a.seller).toBe(vendeur.id)
    expect(await notificationsOf(admin.id)).toHaveLength(1)
  })

  it('un vendeur ne peut pas publier lui-même', async () => {
    const { member } = await makeUsers(payload)
    const vendeur = await member('v@test.bj')
    const a = await createArticle(payload, vendeur)
    await expect(
      payload.update({ collection: 'articles', id: a.id, data: { status: 'Publié' }, user: vendeur, overrideAccess: false }),
    ).rejects.toThrow(/autorisé/)
  })

  it('cycle complet : accepté, annonce finale, publié, 3 notifications au vendeur', async () => {
    const { member, adminWith } = await makeUsers(payload)
    const vendeur = await member('v@test.bj')
    const admin = await adminWith('art@test.bj', ['articles'])
    const a = await createArticle(payload, vendeur)
    const publie = await publishArticle(payload, a, vendeur, admin)
    expect(publie.status).toBe('Publié')
    expect(publie.reviewStage).toBe('finale')
    expect(publie.publishedAt).toBeTruthy()
    expect(await notificationsOf(vendeur.id)).toHaveLength(3)
  })

  it('passer de l’étape initiale directement à « Publié » est refusé', async () => {
    const { member, adminWith } = await makeUsers(payload)
    const vendeur = await member('v@test.bj')
    const admin = await adminWith('art@test.bj', ['articles'])
    const a = await createArticle(payload, vendeur)
    await expect(
      payload.update({ collection: 'articles', id: a.id, data: { status: 'Publié' }, user: admin, overrideAccess: false }),
    ).rejects.toThrow('Transition non autorisée')
  })

  it('demander un complément : reste en attente, le vendeur est prévenu', async () => {
    const { member, adminWith } = await makeUsers(payload)
    const vendeur = await member('v@test.bj')
    const admin = await adminWith('art@test.bj', ['articles'])
    const a = await createArticle(payload, vendeur)
    const b = await payload.update({
      collection: 'articles',
      id: a.id,
      data: { adminFeedback: 'Ajoutez une photo du dos.' },
      user: admin,
      overrideAccess: false,
    })
    expect(b.status).toBe('En attente de validation')
    expect(await notificationsOf(vendeur.id)).toHaveLength(1)
  })

  it('catalogue public : un anonyme ne voit que les articles publiés non vendus', async () => {
    const { member, adminWith } = await makeUsers(payload)
    const vendeur = await member('v@test.bj')
    const admin = await adminWith('art@test.bj', ['articles'])
    await createArticle(payload, vendeur, { title: 'En attente' })
    const publie = await publishArticle(payload, await createArticle(payload, vendeur, { title: 'Publié' }), vendeur, admin)
    const vendu = await publishArticle(payload, await createArticle(payload, vendeur, { title: 'Vendu' }), vendeur, admin)
    await payload.update({ collection: 'articles', id: vendu.id, data: { sold: true } })

    const titles = async (user?: typeof vendeur) =>
      (await payload.find({ collection: 'articles', user, overrideAccess: false })).docs.map((d) => d.title).sort()
    expect(await titles()).toEqual([publie.title])
    expect(await titles(vendeur)).toEqual(['En attente', 'Publié', 'Vendu'])
  })

  it("un vendeur ne modifie pas l'article d'un autre, ni le sien une fois publié", async () => {
    const { member, adminWith } = await makeUsers(payload)
    const vendeur = await member('v@test.bj')
    const autre = await member('autre@test.bj')
    const admin = await adminWith('art@test.bj', ['articles'])
    const a = await createArticle(payload, vendeur)
    const update = (user: typeof vendeur) =>
      payload.update({ collection: 'articles', id: a.id, data: { title: 'Piraté' }, user, overrideAccess: false })
    await expect(update(autre)).rejects.toThrow()
    await publishArticle(payload, a, vendeur, admin)
    await expect(update(vendeur)).rejects.toThrow()
  })
  it("un vendeur ne peut pas joindre la photo d'un autre membre", async () => {
    const { member } = await makeUsers(payload)
    const vendeur = await member('v@test.bj')
    const autre = await member('autre@test.bj')
    const photoAutre = (await createArticle(payload, autre)).photos[0]
    await expect(
      createArticle(payload, vendeur, { photos: [typeof photoAutre === 'object' ? photoAutre.id : photoAutre] }),
    ).rejects.toThrow('Photo non autorisée')
  })
})
