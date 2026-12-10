import type { Payload } from 'payload'
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { getTestPayload, resetCollections } from '../helpers/payload'

let payload: Payload

describe('E-mail « nouvel admin »', () => {
  beforeEach(async () => {
    payload ??= await getTestPayload()
    await resetCollections(payload, ['users'])
    // The first account ever becomes the main admin: create it before spying.
    await payload.create({
      collection: 'users',
      data: { email: 'patronne@test.bj', password: 'mot-de-passe-1', roles: ['membre'] },
    })
    vi.restoreAllMocks()
  })
  afterAll(async () => payload?.destroy())

  const spy = () => vi.spyOn(payload, 'sendEmail').mockResolvedValue(undefined)
  const mails = (s: ReturnType<typeof spy>) =>
    s.mock.calls.map((c) => c[0] as { to: string; html: string })

  it('un compte créé admin reçoit le lien pour choisir son mot de passe', async () => {
    const s = spy()
    await payload.create({
      collection: 'users',
      data: { email: 'awa@test.bj', password: 'x'.repeat(20), roles: ['membre', 'admin'] },
    })
    const [mail] = mails(s)
    expect(mail.to).toBe('awa@test.bj')
    expect(mail.html).toContain('/mot-de-passe/oublie?email=awa%40test.bj')
  })

  it('un membre promu admin reçoit un e-mail une seule fois', async () => {
    const user = await payload.create({
      collection: 'users',
      data: { email: 'eli@test.bj', password: 'mot-de-passe-2', roles: ['membre'] },
    })
    const s = spy()
    expect(s).not.toHaveBeenCalled()
    await payload.update({ collection: 'users', id: user.id, data: { roles: ['membre', 'admin'] } })
    await payload.update({ collection: 'users', id: user.id, data: { firstName: 'Éli' } })
    expect(mails(s)).toHaveLength(1)
    expect(mails(s)[0].html).toContain('/connexion?next=/admin')
  })

  it("un échec d'envoi n'empêche pas la nomination", async () => {
    vi.spyOn(payload, 'sendEmail').mockRejectedValue(new Error('SMTP en panne'))
    const user = await payload.create({
      collection: 'users',
      data: { email: 'zoe@test.bj', password: 'x'.repeat(20), roles: ['membre', 'admin'] },
    })
    expect(user.roles).toContain('admin')
  })

  it('avec noAdminMail, le compte est admin sans e-mail', async () => {
    const s = spy()
    await payload.create({
      collection: 'users',
      data: { email: 'mae@test.bj', password: 'x'.repeat(20), roles: ['membre', 'admin'] },
      context: { noAdminMail: true },
    })
    expect(s).not.toHaveBeenCalled()
  })
})
