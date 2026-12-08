import type { Payload } from 'payload'
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { getMyFavoriteIdsWith, getMyFavoritesWith, LOGIN_FOR_FAVORITE, toggleFavoriteAs } from '@/lib/favorites'

import { createArticle, publishArticle } from '../helpers/articles'
import { getTestPayload, resetCollections } from '../helpers/payload'
import { makeUsers } from '../helpers/users'

let payload: Payload

afterAll(async () => payload?.destroy())

describe('Coups de cœur', () => {
  beforeEach(async () => {
    payload ??= await getTestPayload()
    await resetCollections(payload, ['media', 'users'])
  })
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  })

  async function setup() {
    const { member, adminWith } = await makeUsers(payload)
    const admin = await adminWith('art@test.bj', ['articles'])
    const vendeuse = await member('v@test.bj')
    const awa = await member('awa@test.bj')
    const published = await publishArticle(payload, await createArticle(payload, vendeuse), vendeuse, admin)
    return { vendeuse, awa, published }
  }

  it('il faut être connecté', async () => {
    const { published } = await setup()
    expect(await toggleFavoriteAs(payload, null, published.id)).toEqual({
      ok: false,
      error: LOGIN_FOR_FAVORITE,
      needsLogin: true,
    })
  })

  it('ajoute puis retire ; liste et ids ne montrent que les miens', async () => {
    const { vendeuse, awa, published } = await setup()
    expect(await toggleFavoriteAs(payload, awa, String(published.id))).toEqual({ ok: true, favorite: true })
    expect((await getMyFavoritesWith(payload, awa)).map((a) => a.title)).toEqual(['Chemise en lin'])
    expect(await getMyFavoriteIdsWith(payload, awa)).toEqual([String(published.id)])
    expect(await getMyFavoriteIdsWith(payload, vendeuse)).toEqual([])
    expect(await getMyFavoriteIdsWith(payload, null)).toEqual([])

    expect(await toggleFavoriteAs(payload, awa, published.id)).toEqual({ ok: true, favorite: false })
    expect(await getMyFavoriteIdsWith(payload, awa)).toEqual([])
  })

  it('refuse un article non publié ; un article vendu ou supprimé disparaît de la liste', async () => {
    const { vendeuse, awa, published } = await setup()
    const pending = await createArticle(payload, vendeuse)
    expect(await toggleFavoriteAs(payload, awa, pending.id)).toEqual({ ok: false, error: 'Article introuvable.' })

    await toggleFavoriteAs(payload, awa, published.id)
    await payload.update({ collection: 'articles', id: published.id, data: { sold: true }, overrideAccess: true })
    expect(await getMyFavoritesWith(payload, awa)).toEqual([])

    await payload.delete({ collection: 'articles', id: published.id, overrideAccess: true })
    expect((await payload.find({ collection: 'favorites', overrideAccess: true })).totalDocs).toBe(0)
  })

  it('personne ne lit les coups de cœur des autres', async () => {
    const { vendeuse, awa, published } = await setup()
    await toggleFavoriteAs(payload, awa, published.id)
    const seen = await payload.find({ collection: 'favorites', user: vendeuse, overrideAccess: false })
    expect(seen.totalDocs).toBe(0)
  })
})

describe('Connexion → webhook n8n', () => {
  beforeEach(async () => {
    payload ??= await getTestPayload()
    await resetCollections(payload, ['users'])
  })

  it('chaque connexion envoie l’e-mail et le prénom au webhook', async () => {
    vi.stubEnv('N8N_LOGIN_WEBHOOK_URL', 'http://n8n.test/webhook/footoovine-login')
    vi.stubEnv('N8N_WEBHOOK_SECRET', 'secret')
    const fetch = vi.fn(async () => new Response('{}'))
    vi.stubGlobal('fetch', fetch)
    await payload.create({
      collection: 'users',
      data: { email: 'awa@test.bj', firstName: 'Awa', password: 'motdepasse-test-123', roles: ['membre'] },
    })
    await payload.login({ collection: 'users', data: { email: 'awa@test.bj', password: 'motdepasse-test-123' } })

    await vi.waitFor(() => expect(fetch).toHaveBeenCalledOnce())
    const [url, init] = fetch.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe('http://n8n.test/webhook/footoovine-login')
    expect((init.headers as Record<string, string>)['x-footoovine-secret']).toBe('secret')
    expect(JSON.parse(init.body as string)).toMatchObject({ event: 'login', email: 'awa@test.bj', firstName: 'Awa' })
  })

  it('sans secret partagé, rien n’est envoyé (le webhook peut envoyer des e-mails)', async () => {
    vi.stubEnv('N8N_LOGIN_WEBHOOK_URL', 'http://n8n.test/webhook/footoovine-login')
    vi.stubEnv('N8N_WEBHOOK_SECRET', '')
    const fetch = vi.fn(async () => new Response('{}'))
    vi.stubGlobal('fetch', fetch)
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    await payload.create({ collection: 'users', data: { email: 'b@test.bj', password: 'motdepasse-test-123', roles: ['membre'] } })
    await payload.login({ collection: 'users', data: { email: 'b@test.bj', password: 'motdepasse-test-123' } })
    expect(fetch).not.toHaveBeenCalled()
  })
})
