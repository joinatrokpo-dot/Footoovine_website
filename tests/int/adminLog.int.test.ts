import type { Payload } from 'payload'
import { afterAll, beforeEach, describe, expect, it } from 'vitest'

import { reviewSubmissionAs } from '@/lib/admin'
import { getAdminActionsAs } from '@/lib/data/admin'
import { reviewIdentityAs } from '@/lib/identity'
import { createArticle } from '../helpers/articles'
import { getTestPayload, resetCollections } from '../helpers/payload'
import { makeUsers } from '../helpers/users'

let payload: Payload

describe('Historique de l’équipe', () => {
  beforeEach(async () => {
    payload ??= await getTestPayload()
    await resetCollections(payload, ['admin-actions', 'notifications', 'articles', 'media', 'users'])
  })
  afterAll(async () => payload?.destroy())

  it('note qui a accepté un article et vérifié une photo ; réservé aux comptes « comptes »', async () => {
    const { member, adminWith } = await makeUsers(payload)
    const vendeur = await member('v@test.bj')
    const awa = await payload.update({
      collection: 'users',
      id: (await adminWith('awa@test.bj', ['articles'])).id,
      data: { firstName: 'Awa' },
    })
    const owner = await adminWith('owner@test.bj', ['comptes'])
    const a = await createArticle(payload, vendeur)
    expect(await reviewSubmissionAs(payload, awa, a.id, 'accepter')).toEqual({ ok: true })
    await payload.update({ collection: 'users', id: vendeur.id, data: { identityStatus: 'à vérifier' } })
    expect(await reviewIdentityAs(payload, awa, vendeur.id, 'vérifiée')).toEqual({ ok: true })

    const rows = await getAdminActionsAs(payload, owner)
    expect(rows.map((r) => [r.by, r.action])).toEqual([
      ['Awa', expect.stringMatching(/^Vérifié la photo d’identité/)],
      ['Awa', expect.stringMatching(/^Accepté l’article « Chemise en lin »/)],
    ])
    await expect(getAdminActionsAs(payload, awa)).rejects.toThrow()
  })
})
