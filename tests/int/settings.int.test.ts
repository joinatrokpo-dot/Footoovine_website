import type { Payload } from 'payload'
import { afterAll, beforeEach, describe, expect, it } from 'vitest'

import { Settings } from '@/globals/Settings'
import { getSettings } from '@/lib/settings'

import { getTestPayload, resetCollections } from '../helpers/payload'
import { makeUsers } from '../helpers/users'

let payload: Payload

describe('Réglages (commission)', () => {
  beforeEach(async () => {
    payload ??= await getTestPayload()
    await resetCollections(payload, ['users'])
    await payload.updateGlobal({ slug: 'settings', data: { commissionRate: 30 } })
  })
  afterAll(async () => payload?.destroy())

  it('le taux enregistré est celui lu par le site', async () => {
    expect(await getSettings(payload)).toEqual({ commissionRate: 30 })
  })

  it('valeur par défaut : 20 %', () => {
    const field = Settings.fields.find((f) => 'name' in f && f.name === 'commissionRate')
    expect(field && 'defaultValue' in field ? field.defaultValue : undefined).toBe(20)
  })

  it('un taux hors de 0–100 est refusé', async () => {
    await expect(payload.updateGlobal({ slug: 'settings', data: { commissionRate: 130 } })).rejects.toThrow()
    await expect(payload.updateGlobal({ slug: 'settings', data: { commissionRate: -1 } })).rejects.toThrow()
    expect((await getSettings(payload)).commissionRate).toBe(30)
  })

  it('un membre ne peut pas modifier le taux', async () => {
    const { member } = await makeUsers(payload)
    const m = await member('m@test.bj')
    await expect(
      payload.updateGlobal({ slug: 'settings', data: { commissionRate: 10 }, user: m, overrideAccess: false }),
    ).rejects.toThrow()
  })

  it('un admin sans la permission « réglages » ne peut pas modifier le taux, un admin avec oui', async () => {
    const { adminWith } = await makeUsers(payload)
    const articles = await adminWith('art@test.bj', ['articles'])
    const reglages = await adminWith('reg@test.bj', ['reglages'])
    await expect(
      payload.updateGlobal({ slug: 'settings', data: { commissionRate: 10 }, user: articles, overrideAccess: false }),
    ).rejects.toThrow()
    await payload.updateGlobal({ slug: 'settings', data: { commissionRate: 25 }, user: reglages, overrideAccess: false })
    expect((await getSettings(payload)).commissionRate).toBe(25)
  })

  it('tout le monde peut lire les réglages (affichés au panier et dans la politique de vente)', async () => {
    const s = await payload.findGlobal({ slug: 'settings', overrideAccess: false })
    expect(s.commissionRate).toBe(30)
  })
})
