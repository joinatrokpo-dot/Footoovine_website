import { sql, type MigrateDownArgs, type MigrateUpArgs } from '@payloadcms/db-postgres'
import type { Payload } from 'payload'
import { afterAll, beforeEach, describe, expect, it } from 'vitest'

import { getCatalogArticlesWith } from '@/lib/data/catalog'
import { down, up } from '@/migrations/20261221_120000_clothing_categories'

import { createArticle, publishArticle } from '../helpers/articles'
import { getTestPayload, resetCollections } from '../helpers/payload'
import { makeUsers } from '../helpers/users'

let payload: Payload

describe('Catégories', () => {
  beforeEach(async () => {
    payload ??= await getTestPayload()
    await resetCollections(payload, ['users'])
  })
  afterAll(async () => payload?.destroy())

  it('les catégories de départ existent, dans l’ordre, avec la taille pour les vêtements et les chaussures', async () => {
    const { docs } = await payload.find({ collection: 'categories', sort: 'order', limit: 50, overrideAccess: false })
    const initial = docs.filter((c) => !c.name.startsWith('Test'))
    const clothing = ['Robes', 'Pantalons', 'Jupes', 'Chemises', 'Hauts', 'Ensembles', 'Vestes & manteaux', 'Autres vêtements']
    expect(initial.map((c) => c.name)).toEqual([
      ...clothing,
      'Chaussures',
      'Accessoires',
      'Parfumerie & soins',
      'Bijoux',
      'Livres',
      'Décoration',
    ])
    expect(initial.filter((c) => c.hasSize).map((c) => c.name)).toEqual([...clothing, 'Chaussures'])
  })

  it('un admin « catégories » ajoute une catégorie, le slug est généré', async () => {
    const { adminWith } = await makeUsers(payload)
    const a = await adminWith('cat@test.bj', ['categories'])
    const c = await payload.create({
      collection: 'categories',
      data: { name: 'Test Gadgets & déco' },
      user: a,
      overrideAccess: false,
    })
    expect(c.slug).toBe('test-gadgets-deco')
    await payload.delete({ collection: 'categories', id: c.id })
  })

  it('deux catégories ne peuvent pas avoir le même nom', async () => {
    await expect(payload.create({ collection: 'categories', data: { name: 'Robes' } })).rejects.toThrow()
  })

  it('un membre ou un admin sans la permission ne peut pas créer de catégorie', async () => {
    const { member, adminWith } = await makeUsers(payload)
    for (const user of [await member('m@test.bj'), await adminWith('art@test.bj', ['articles'])]) {
      await expect(
        payload.create({ collection: 'categories', data: { name: 'Test Interdit' }, user, overrideAccess: false }),
      ).rejects.toThrow()
    }
  })

  it('un ancien filtre « Vêtements » renvoie les articles de « Autres vêtements »', async () => {
    const { member, adminWith } = await makeUsers(payload)
    const seller = await member('vendeuse-cat@test.bj')
    const admin = await adminWith('admin-cat@test.bj', ['articles'])
    const article = await createArticle(payload, seller, { title: 'Test Ancien Filtre' })
    await publishArticle(payload, article, seller, admin)

    try {
      const found = await getCatalogArticlesWith(payload, { category: 'Vêtements' })
      expect(found.map((a) => a.title)).toContain('Test Ancien Filtre')
    } finally {
      await resetCollections(payload, ['articles', 'media'])
    }
  })

  it('la migration réutilise « robes » / « Vestes manteaux », garde l’id de « Vêtements » et down ne supprime que ce que up a créé', async () => {
    const { member } = await makeUsers(payload)
    const seller = await member('vendeuse-mig@test.bj')
    const db = payload.db.drizzle
    const req = { payload } as MigrateUpArgs['req']
    const runUp = () => up({ db, payload, req } as MigrateUpArgs)
    const runDown = () => down({ db, payload, req } as MigrateDownArgs)

    const { docs: beforeCats } = await payload.find({ collection: 'categories', limit: 50 })
    const findCat = (name: string) => beforeCats.find((c) => c.name === name)!
    const robesOrig = findCat('Robes')
    const vestesOrig = findCat('Vestes & manteaux')
    const autresOrig = findCat('Autres vêtements')
    const pantalonOrig = findCat('Pantalons')

    try {
      // Simulate a DB before the migration: « Vêtements » still named so, manual « robes » and « Vestes manteaux », no « Pantalons ».
      await payload.update({ collection: 'categories', id: autresOrig.id, data: { name: 'Vêtements', order: 10 } })
      await payload.update({ collection: 'categories', id: robesOrig.id, data: { name: 'robes', hasSize: false, order: 50 } })
      await payload.update({ collection: 'categories', id: vestesOrig.id, data: { name: 'Vestes manteaux', hasSize: false, order: 60 } })
      await payload.delete({ collection: 'categories', id: pantalonOrig.id })
      await db.execute(sql`DROP TABLE IF EXISTS "_migration_20261221_clothing_categories"`)

      const article = await createArticle(payload, seller, {
        title: 'Article Vêtements migration',
        category: autresOrig.id,
      })

      await runUp()

      const { docs: afterUp } = await payload.find({ collection: 'categories', limit: 50 })
      const bySlug = (slug: string) => afterUp.filter((c) => c.slug === slug)
      // No duplicates: manual categories keep their id and name.
      expect(bySlug('robes')).toHaveLength(1)
      expect(bySlug('robes')[0].id).toBe(robesOrig.id)
      expect(bySlug('robes')[0].name).toBe('robes')
      expect(bySlug('robes')[0].hasSize).toBe(true)
      expect(bySlug('vestes-manteaux')).toHaveLength(1)
      expect(bySlug('vestes-manteaux')[0].id).toBe(vestesOrig.id)
      expect(bySlug('pantalons')).toHaveLength(1)

      // « Vêtements » kept its id, became « Autres vêtements », and the article stayed attached to it.
      const renamed = afterUp.find((c) => c.id === autresOrig.id)!
      expect(renamed.name).toBe('Autres vêtements')
      const reloadedArticle = await payload.findByID({ collection: 'articles', id: article.id, depth: 0 })
      expect(reloadedArticle.category).toBe(autresOrig.id)

      await runDown()

      const { docs: afterDown } = await payload.find({ collection: 'categories', limit: 50 })
      // Pre-existing categories remain; only newly created ones (e.g. Pantalons) are deleted.
      expect(afterDown.find((c) => c.id === robesOrig.id)).toBeTruthy()
      expect(afterDown.find((c) => c.id === vestesOrig.id)).toBeTruthy()
      expect(afterDown.find((c) => c.slug === 'pantalons')).toBeUndefined()
      expect(afterDown.find((c) => c.id === autresOrig.id)?.name).toBe('Vêtements')
    } finally {
      await resetCollections(payload, ['articles', 'media'])
      await db.execute(sql`DROP TABLE IF EXISTS "_migration_20261221_clothing_categories"`)
      await payload.update({ collection: 'categories', id: autresOrig.id, data: { name: 'Autres vêtements', hasSize: true, order: 9 } })
      await payload.update({ collection: 'categories', id: robesOrig.id, data: { name: 'Robes', hasSize: true, order: 1 } })
      await payload.update({ collection: 'categories', id: vestesOrig.id, data: { name: 'Vestes & manteaux', hasSize: true, order: 7 } })
      const pantalonNow = (await payload.find({ collection: 'categories', where: { slug: { equals: 'pantalons' } }, limit: 1 })).docs[0]
      if (!pantalonNow) {
        await payload.create({ collection: 'categories', data: { name: 'Pantalons', hasSize: true, order: 2 } })
      }
    }
  })

  it('si « Autres vêtements » existe déjà, la migration y déplace les articles de « Vêtements », supprime « Vêtements », et down la recrée', async () => {
    const { member } = await makeUsers(payload)
    const seller = await member('vendeuse-mig2@test.bj')
    const db = payload.db.drizzle
    const req = { payload } as MigrateUpArgs['req']

    const oldCat = await payload.create({
      collection: 'categories',
      data: { name: 'Vêtements', hasSize: true, order: 99 },
    })
    const otherCat = (
      await payload.find({ collection: 'categories', where: { slug: { equals: 'autres-vetements' } }, limit: 1 })
    ).docs[0]

    try {
      const article = await createArticle(payload, seller, {
        title: 'Article à déplacer',
        category: oldCat.id,
      })

      await up({ db, payload, req } as MigrateUpArgs)

      const remainingOld = (
        await payload.find({ collection: 'categories', where: { id: { equals: oldCat.id } }, limit: 1 })
      ).docs[0]
      expect(remainingOld).toBeUndefined()
      const reloadedArticle = await payload.findByID({ collection: 'articles', id: article.id, depth: 0 })
      expect(reloadedArticle.category).toBe(otherCat.id)

      await down({ db, payload, req } as MigrateDownArgs)

      const restoredOld = (
        await payload.find({ collection: 'categories', where: { slug: { equals: 'vetements' } }, limit: 1 })
      ).docs[0]
      expect(restoredOld).toBeTruthy()
      const restoredArticle = await payload.findByID({ collection: 'articles', id: article.id, depth: 0 })
      expect(restoredArticle.category).toBe(restoredOld.id)
    } finally {
      await resetCollections(payload, ['articles', 'media'])
      await db.execute(sql`DROP TABLE IF EXISTS "_migration_20261221_clothing_categories"`)
      const leftover = (
        await payload.find({ collection: 'categories', where: { slug: { equals: 'vetements' } }, limit: 1 })
      ).docs[0]
      if (leftover) await payload.delete({ collection: 'categories', id: leftover.id })
    }
  })
})
