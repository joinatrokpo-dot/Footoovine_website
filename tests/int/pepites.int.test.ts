import type { Payload } from 'payload'
import { afterAll, beforeEach, describe, expect, it } from 'vitest'

import { setPepitesAs } from '@/lib/admin'
import { getPepitesWith } from '@/lib/data/catalog'

import { createArticle, publishArticle } from '../helpers/articles'
import { getTestPayload, resetCollections } from '../helpers/payload'
import { makeUsers } from '../helpers/users'

let payload: Payload

describe('Pépites du mois', () => {
  beforeEach(async () => {
    payload ??= await getTestPayload()
    await resetCollections(payload, ['media', 'users'])
    await payload.updateGlobal({ slug: 'settings', data: { pepites: [] } })
  })
  afterAll(async () => payload?.destroy())

  async function setup() {
    const { member, adminWith } = await makeUsers(payload)
    const art = await adminWith('art@test.bj', ['articles'])
    const cmd = await adminWith('cmd@test.bj', ['commandes'])
    const vendeur = await member('v@test.bj')
    const publish = async (title: string) => publishArticle(payload, await createArticle(payload, vendeur, { title }), vendeur, art)
    return { art, cmd, vendeur, publish }
  }

  it('l’équipe articles choisit jusqu’à 3 pépites, montrées dans l’ordre choisi', async () => {
    const { art, publish } = await setup()
    const [a, b, c, d] = [await publish('A'), await publish('B'), await publish('C'), await publish('D')]
    expect(await setPepitesAs(payload, art, [String(c.id), String(a.id)])).toEqual({ ok: true })
    expect((await getPepitesWith(payload)).map((p) => p.title)).toEqual(['C', 'A'])
    expect((await setPepitesAs(payload, art, [a.id, b.id, c.id, d.id])).ok).toBe(false)
    expect(await setPepitesAs(payload, art, [])).toEqual({ ok: true })
    expect(await getPepitesWith(payload)).toEqual([])
  })

  it('refusé sans la permission « articles », ou pour un article non publié', async () => {
    const { art, cmd, vendeur, publish } = await setup()
    const a = await publish('A')
    expect((await setPepitesAs(payload, cmd, [a.id])).ok).toBe(false)
    expect((await setPepitesAs(payload, vendeur, [a.id])).ok).toBe(false)
    const draft = await createArticle(payload, vendeur, { title: 'Brouillon' })
    expect((await setPepitesAs(payload, art, [draft.id])).ok).toBe(false)
    expect((await setPepitesAs(payload, art, ['abc'])).ok).toBe(false)
  })

  it('une pépite vendue disparaît de la page', async () => {
    const { art, publish } = await setup()
    const [a, b] = [await publish('A'), await publish('B')]
    await setPepitesAs(payload, art, [a.id, b.id])
    await payload.update({ collection: 'articles', id: a.id, data: { sold: true } })
    expect((await getPepitesWith(payload)).map((p) => p.title)).toEqual(['B'])
  })
})
