import type { Payload } from 'payload'
import { afterAll, beforeEach, describe, expect, it } from 'vitest'

import { reportSellerAs } from '@/lib/reports'

import { createArticle, publishArticle } from '../helpers/articles'
import { getTestPayload, resetCollections } from '../helpers/payload'
import { makeUsers } from '../helpers/users'

let payload: Payload

async function setup() {
  const { member, adminWith } = await makeUsers(payload)
  const admin = await adminWith('art@test.bj', ['articles'])
  const vendeur = await member('v@test.bj')
  const membre = await member('m@test.bj')
  const article = await publishArticle(payload, await createArticle(payload, vendeur), vendeur, admin)
  return { admin, vendeur, membre, articleId: String(article.id) }
}

const reason = 'Annonce trompeuse'

describe('Signalement d’un vendeur', () => {
  beforeEach(async () => {
    payload ??= await getTestPayload()
    await resetCollections(payload, ['media', 'users'])
  })
  afterAll(async () => payload?.destroy())

  it('signalement enregistré, admin prévenu, visible par l’admin seulement', async () => {
    const { admin, vendeur, membre, articleId } = await setup()
    expect(await reportSellerAs(payload, membre, { articleId, reason })).toEqual({ ok: true })
    const read = (user: typeof admin) =>
      payload.find({ collection: 'seller-reports', user, overrideAccess: false }).then((r) => r.totalDocs)
    expect(await read(admin)).toBe(1)
    await expect(read(membre)).rejects.toThrow()
    await expect(read(vendeur)).rejects.toThrow()
    const alerts = await payload.count({
      collection: 'notifications',
      where: { and: [{ recipient: { equals: admin.id } }, { kind: { equals: 'signalement' } }] },
    })
    expect(alerts.totalDocs).toBe(1)
  })

  it('doublon refusé, même en parallèle', async () => {
    const { membre, articleId } = await setup()
    const results = await Promise.all([
      reportSellerAs(payload, membre, { articleId, reason }),
      reportSellerAs(payload, membre, { articleId, reason }),
    ])
    expect(results.filter((r) => r.ok)).toHaveLength(1)
    expect((await reportSellerAs(payload, membre, { articleId, reason })).ok).toBe(false)
  })

  it('anonyme, raison vide, propre annonce ou article inconnu refusés', async () => {
    const { vendeur, membre, articleId } = await setup()
    expect((await reportSellerAs(payload, null, { articleId, reason })).ok).toBe(false)
    expect((await reportSellerAs(payload, membre, { articleId, reason: '  ' })).ok).toBe(false)
    expect((await reportSellerAs(payload, vendeur, { articleId, reason })).ok).toBe(false)
    expect((await reportSellerAs(payload, membre, { articleId: '999999', reason })).ok).toBe(false)
    expect(await payload.count({ collection: 'seller-reports' }).then((r) => r.totalDocs)).toBe(0)
  })
})
