import type { Payload } from 'payload'
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { getTestPayload, resetCollections } from '../helpers/payload'
import { makeUsers } from '../helpers/users'

// Inside a real request, e-mails wait for after(): collect the callbacks and run them once the login is done.
const pending: (() => Promise<unknown>)[] = []
vi.mock('next/server.js', () => ({ after: (fn: () => Promise<unknown>) => pending.push(fn) }))
const runAfter = async () => {
  while (pending.length) await pending.shift()!()
}

let payload: Payload

describe('Bienvenue envoyée après la réponse', () => {
  beforeEach(async () => {
    payload ??= await getTestPayload()
    await resetCollections(payload, ['logins', 'users'])
    vi.restoreAllMocks()
    pending.length = 0
  })
  afterAll(async () => payload?.destroy())

  const login = (email: string) => payload.login({ collection: 'users', data: { email, password: 'motdepasse-test-123' } })
  const welcomes = (s: { mock: { calls: unknown[][] } }) =>
    s.mock.calls.filter((c) => (c[0] as { subject: string }).subject === 'Bienvenue sur Footoovine')

  it('part une fois la connexion enregistrée', async () => {
    const { member } = await makeUsers(payload)
    await member('awa@test.bj')
    const s = vi.spyOn(payload, 'sendEmail').mockResolvedValue(undefined)
    await login('awa@test.bj')
    expect(welcomes(s)).toHaveLength(0)
    await runAfter()
    expect(welcomes(s)).toHaveLength(1)
  })

  it('deux premières connexions simultanées : la personne est quand même accueillie', async () => {
    const { member } = await makeUsers(payload)
    await member('awa@test.bj')
    const s = vi.spyOn(payload, 'sendEmail').mockResolvedValue(undefined)
    await Promise.all([login('awa@test.bj'), login('awa@test.bj')])
    await runAfter()
    expect(welcomes(s).length).toBeGreaterThanOrEqual(1)
  })

  it('connexion non enregistrée : bienvenue reportée, pas perdue', async () => {
    const { member } = await makeUsers(payload)
    await member('awa@test.bj')
    const s = vi.spyOn(payload, 'sendEmail').mockResolvedValue(undefined)
    const create = payload.create.bind(payload)
    const failLogins = vi
      .spyOn(payload, 'create')
      .mockImplementation(((args: Parameters<typeof create>[0]) =>
        args.collection === 'logins' ? Promise.reject(new Error('base indisponible')) : create(args)) as typeof create)
    await login('awa@test.bj')
    await runAfter()
    expect(welcomes(s)).toHaveLength(0)
    failLogins.mockRestore()
    await login('awa@test.bj')
    await runAfter()
    expect(welcomes(s)).toHaveLength(1)
  })
})
