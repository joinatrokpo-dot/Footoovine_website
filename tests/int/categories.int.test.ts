import type { Payload } from 'payload'
import { afterAll, beforeEach, describe, expect, it } from 'vitest'

import { getTestPayload, resetCollections } from '../helpers/payload'
import { makeUsers } from '../helpers/users'

let payload: Payload

describe('Catégories', () => {
  beforeEach(async () => {
    payload ??= await getTestPayload()
    await resetCollections(payload, ['users'])
  })
  afterAll(async () => payload?.destroy())

  it('les 7 catégories de départ existent, dans l’ordre, avec la taille pour vêtements et chaussures', async () => {
    const { docs } = await payload.find({ collection: 'categories', sort: 'order', limit: 50, overrideAccess: false })
    const initial = docs.filter((c) => !c.name.startsWith('Test'))
    expect(initial.map((c) => c.name)).toEqual([
      'Vêtements',
      'Chaussures',
      'Accessoires',
      'Parfumerie & soins',
      'Bijoux',
      'Livres',
      'Décoration',
    ])
    expect(initial.filter((c) => c.hasSize).map((c) => c.name)).toEqual(['Vêtements', 'Chaussures'])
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
    await expect(payload.create({ collection: 'categories', data: { name: 'Vêtements' } })).rejects.toThrow()
  })

  it('un membre ou un admin sans la permission ne peut pas créer de catégorie', async () => {
    const { member, adminWith } = await makeUsers(payload)
    for (const user of [await member('m@test.bj'), await adminWith('art@test.bj', ['articles'])]) {
      await expect(
        payload.create({ collection: 'categories', data: { name: 'Test Interdit' }, user, overrideAccess: false }),
      ).rejects.toThrow()
    }
  })
})
