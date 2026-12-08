import type { Payload } from 'payload'
import sharp from 'sharp'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import { createArticle, publishArticle } from '../helpers/articles'
import { getTestPayload, resetCollections } from '../helpers/payload'
import { makeUsers } from '../helpers/users'

let payload: Payload
let png: Buffer

const file = (data: Buffer, name = 'photo.png', mimetype = 'image/png') => ({ data, name, mimetype, size: data.length })

describe('Photos (media)', () => {
  beforeAll(async () => {
    png = await sharp({ create: { width: 4, height: 4, channels: 3, background: '#7C3AED' } }).png().toBuffer()
  })
  beforeEach(async () => {
    payload ??= await getTestPayload()
    await resetCollections(payload, ['notifications', 'articles', 'media', 'users'])
  })
  afterAll(async () => payload?.destroy())

  it("le propriétaire est celui qui envoie la photo, et ne peut pas être changé", async () => {
    const { member } = await makeUsers(payload)
    const a = await member('a@test.bj')
    const b = await member('b@test.bj')
    const m = await payload.create({
      collection: 'media',
      data: { alt: 'Chemise', usage: 'article', owner: b.id },
      file: file(png),
      user: a,
      overrideAccess: false,
    })
    expect(typeof m.owner === 'object' ? m.owner?.id : m.owner).toBe(a.id)
  })

  it('seules les images sont acceptées', async () => {
    const { member } = await makeUsers(payload)
    const a = await member('a@test.bj')
    await expect(
      payload.create({
        collection: 'media',
        data: { alt: 'x', usage: 'article' },
        file: file(Buffer.from('#!/bin/sh\necho pirate'), 'script.sh', 'text/x-shellscript'),
        user: a,
        overrideAccess: false,
      }),
    ).rejects.toThrow()
  })

  it('un visiteur ne peut pas envoyer de photo', async () => {
    await expect(
      payload.create({ collection: 'media', data: { alt: 'x', usage: 'article' }, file: file(png), overrideAccess: false }),
    ).rejects.toThrow()
  })

  it("une photo d'article non publiée et une preuve de réclamation ne sont visibles que par leur auteur et l'équipe concernée", async () => {
    const { member, adminWith } = await makeUsers(payload)
    const acheteur = await member('acheteur@test.bj')
    const autre = await member('autre@test.bj')
    const admin = await adminWith('rec@test.bj', ['reclamations'])
    const adminArticles = await adminWith('art@test.bj', ['articles'])
    const photoArticle = await payload.create({
      collection: 'media',
      data: { alt: 'Robe', usage: 'article' },
      file: file(png),
      user: autre,
      overrideAccess: false,
    })
    const preuve = await payload.create({
      collection: 'media',
      data: { alt: 'Accroc', usage: 'reclamation' },
      file: file(png),
      user: acheteur,
      overrideAccess: false,
    })
    const visibleBy = async (user?: typeof acheteur) =>
      (await payload.find({ collection: 'media', user, overrideAccess: false })).docs.map((d) => d.id).sort()

    expect(await visibleBy()).toEqual([])
    expect(await visibleBy(autre)).toEqual([photoArticle.id])
    expect(await visibleBy(adminArticles)).toEqual([photoArticle.id])
    expect(await visibleBy(acheteur)).toEqual([preuve.id])
    expect(await visibleBy(admin)).toEqual([photoArticle.id, preuve.id].sort())
  })

  it("une photo devient publique à la publication de l'article, et redevient privée s'il est supprimé", async () => {
    const { member, adminWith } = await makeUsers(payload)
    const vendeuse = await member('vendeuse@test.bj')
    const visiteurVoit = async () => (await payload.find({ collection: 'media', overrideAccess: false })).totalDocs

    const article = await createArticle(payload, vendeuse)
    expect(await visiteurVoit()).toBe(0)

    await publishArticle(payload, article, vendeuse, await adminWith('art@test.bj', ['articles']))
    expect(await visiteurVoit()).toBe(1)

    await payload.delete({ collection: 'articles', id: article.id })
    expect(await visiteurVoit()).toBe(0)
  })

  it('personne ne peut rendre publique sa propre photo', async () => {
    const { member } = await makeUsers(payload)
    const a = await member('a@test.bj')
    const m = await payload.create({
      collection: 'media',
      data: { alt: 'x', usage: 'article', public: true },
      file: file(png),
      user: a,
      overrideAccess: false,
    })
    expect(m.public).toBe(false)
    const after = await payload.update({ collection: 'media', id: m.id, data: { public: true }, user: a, overrideAccess: false })
    expect(after.public).toBe(false)
  })

  it("un admin « articles » gère les photos d'article mais ne peut pas supprimer une preuve de réclamation", async () => {
    const { member, adminWith } = await makeUsers(payload)
    const acheteur = await member('acheteur@test.bj')
    const adminArticles = await adminWith('art@test.bj', ['articles'])
    const photo = await payload.create({
      collection: 'media',
      data: { alt: 'Robe', usage: 'article' },
      file: file(png),
      user: acheteur,
      overrideAccess: false,
    })
    const preuve = await payload.create({
      collection: 'media',
      data: { alt: 'Accroc', usage: 'reclamation' },
      file: file(png),
      user: acheteur,
      overrideAccess: false,
    })
    await expect(
      payload.delete({ collection: 'media', id: preuve.id, user: adminArticles, overrideAccess: false }),
    ).rejects.toThrow()
    await payload.delete({ collection: 'media', id: photo.id, user: adminArticles, overrideAccess: false })
  })

  it("on ne peut pas supprimer la photo de quelqu'un d'autre", async () => {
    const { member } = await makeUsers(payload)
    const a = await member('a@test.bj')
    const b = await member('b@test.bj')
    const m = await payload.create({
      collection: 'media',
      data: { alt: 'x', usage: 'article' },
      file: file(png),
      user: a,
      overrideAccess: false,
    })
    await expect(payload.delete({ collection: 'media', id: m.id, user: b, overrideAccess: false })).rejects.toThrow()
  })
})
