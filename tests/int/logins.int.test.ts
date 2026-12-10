import type { Payload } from 'payload'
import { afterAll, beforeEach, describe, expect, it } from 'vitest'

import { getTestPayload, resetCollections } from '../helpers/payload'

let payload: Payload

afterAll(async () => payload?.destroy())

describe('Comptage des connexions', () => {
  beforeEach(async () => {
    payload ??= await getTestPayload()
    await resetCollections(payload, ['logins', 'users'])
  })

  it('chaque connexion est comptée, lisible seulement avec la permission « Comptes »', async () => {
    // The first account ever is the main admin (all permissions).
    const owner = await payload.create({
      collection: 'users',
      data: { email: 'patronne@test.bj', password: 'mot-de-passe-1', roles: ['membre'] },
    })
    const admin = await payload.create({
      collection: 'users',
      data: { email: 'awa@test.bj', password: 'mot-de-passe-2', roles: ['membre', 'admin'], adminPermissions: ['articles'] },
    })
    await payload.login({ collection: 'users', data: { email: 'awa@test.bj', password: 'mot-de-passe-2' } })
    await payload.login({ collection: 'users', data: { email: 'awa@test.bj', password: 'mot-de-passe-2' } })

    const asOwner = await payload.find({ collection: 'logins', user: owner, overrideAccess: false })
    expect(asOwner.totalDocs).toBe(2)
    await expect(
      payload.find({ collection: 'logins', user: admin, overrideAccess: false }),
    ).rejects.toThrow()

    // Deleting the account keeps its logins in the counts.
    await payload.delete({ collection: 'users', id: admin.id })
    expect((await payload.count({ collection: 'logins' })).totalDocs).toBe(2)
  })
})

describe('Tableau de bord de l’admin principale', () => {
  beforeEach(async () => {
    payload ??= await getTestPayload()
    await resetCollections(payload, ['logins', 'users'])
  })

  it('compte les connexions et inscriptions du mois, réservé à la permission « Comptes »', async () => {
    const { getOwnerTrendsAs } = await import('@/lib/data/admin')
    const owner = await payload.create({
      collection: 'users',
      data: { email: 'patronne@test.bj', password: 'mot-de-passe-1', roles: ['membre'] },
    })
    const admin = await payload.create({
      collection: 'users',
      data: { email: 'awa@test.bj', password: 'mot-de-passe-2', roles: ['membre', 'admin'], adminPermissions: ['reversements'] },
    })
    await payload.login({ collection: 'users', data: { email: 'awa@test.bj', password: 'mot-de-passe-2' } })

    const trends = await getOwnerTrendsAs(payload, owner)
    expect(trends.logins).toHaveLength(12)
    expect(trends.logins.at(-1)!.value).toBe(1)
    expect(trends.signups.at(-1)!.value).toBe(2)
    await expect(getOwnerTrendsAs(payload, admin)).rejects.toThrow()
  })
})
