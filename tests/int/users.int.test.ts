import type { Payload } from 'payload'
import { afterAll, beforeEach, describe, expect, it } from 'vitest'

import { getTestPayload, resetCollections } from '../helpers/payload'

let payload: Payload

const newUser = (email: string) =>
  payload.create({
    collection: 'users',
    data: { email, password: 'motdepasse-test-123', roles: ['membre'] },
    overrideAccess: false,
  })

describe('Users', () => {
  beforeEach(async () => {
    payload ??= await getTestPayload()
    await resetCollections(payload, ['users'])
  })

  afterAll(async () => {
    await payload?.destroy()
  })

  it('le premier compte créé devient administrateur avec toutes les permissions', async () => {
    const first = await newUser('premier@test.bj')
    const second = await newUser('second@test.bj')
    expect(first.roles).toEqual(['membre', 'admin'])
    expect(first.adminPermissions).toContain('comptes')
    expect(second.roles).toEqual(['membre'])
  })

  it("un membre ne voit que son propre compte", async () => {
    await newUser('admin@test.bj')
    const a = await newUser('a@test.bj')
    await newUser('b@test.bj')
    const { docs } = await payload.find({ collection: 'users', user: a, overrideAccess: false })
    expect(docs.map((u) => u.email)).toEqual(['a@test.bj'])
  })

  it('un membre ne peut pas se donner le rôle admin', async () => {
    await newUser('admin@test.bj')
    const a = await newUser('a@test.bj')
    const updated = await payload.update({
      collection: 'users',
      id: a.id,
      data: { roles: ['membre', 'admin'], adminPermissions: ['reglages'] },
      user: a,
      overrideAccess: false,
    })
    expect(updated.roles).toEqual(['membre'])
    expect(updated.adminPermissions ?? []).toEqual([])
  })

  it("un inconnu qui s'inscrit avec le rôle admin reste membre", async () => {
    await newUser('admin@test.bj')
    const intrus = await payload.create({
      collection: 'users',
      data: { email: 'intrus@test.bj', password: 'motdepasse-test-123', roles: ['admin'] },
      overrideAccess: false,
    })
    expect(intrus.roles).toEqual(['membre'])
  })

  it("seule l'admin principale entre dans /cms, pas un membre ni une autre admin", async () => {
    const admin = await newUser('admin@test.bj')
    const membre = await newUser('m@test.bj')
    const equipe = await payload.update({
      collection: 'users',
      id: (await newUser('equipe@test.bj')).id,
      data: { roles: ['membre', 'admin'], adminPermissions: ['articles', 'commandes', 'reclamations', 'reglages'] },
    })
    const canAccess = payload.collections.users.config.access.admin!
    expect(await canAccess({ req: { user: { ...membre, collection: 'users' } } } as never)).toBe(false)
    expect(await canAccess({ req: { user: { ...equipe, collection: 'users' } } } as never)).toBe(false)
    expect(await canAccess({ req: { user: { ...admin, collection: 'users' } } } as never)).toBe(true)
  })

  it("un admin limité aux articles ne peut pas s'ajouter d'autres permissions", async () => {
    const chef = await newUser('chef@test.bj')
    const limite = await payload.update({
      collection: 'users',
      id: (await newUser('limite@test.bj')).id,
      data: { roles: ['membre', 'admin'], adminPermissions: ['articles'] },
      user: chef,
      overrideAccess: false,
    })
    const updated = await payload.update({
      collection: 'users',
      id: limite.id,
      data: { roles: ['membre', 'admin'], adminPermissions: ['articles', 'comptes', 'reglages'] },
      user: limite,
      overrideAccess: false,
    })
    expect(updated.adminPermissions).toEqual(['articles'])
  })

  it("un membre ne peut pas supprimer un autre compte", async () => {
    await newUser('admin@test.bj')
    const a = await newUser('a@test.bj')
    const b = await newUser('b@test.bj')
    await expect(
      payload.delete({ collection: 'users', id: b.id, user: a, overrideAccess: false }),
    ).rejects.toThrow()
  })
})
