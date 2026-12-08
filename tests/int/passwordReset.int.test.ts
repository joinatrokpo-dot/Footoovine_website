import type { Payload } from 'payload'
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { requestPasswordResetWith, resetPasswordWith } from '@/lib/account'

import { getTestPayload, resetCollections } from '../helpers/payload'

let payload: Payload

describe('Mot de passe oublié', () => {
  beforeEach(async () => {
    payload ??= await getTestPayload()
    await resetCollections(payload, ['users'])
    vi.restoreAllMocks()
  })
  afterAll(async () => payload?.destroy())

  const sent = () => vi.spyOn(payload.email, 'sendEmail').mockResolvedValue(undefined)
  const tokenIn = (html: string) => decodeURIComponent(html.match(/\/mot-de-passe\/nouveau\?token=([^"&]+)/)![1])

  it("envoie un lien vers le site, puis le nouveau mot de passe permet de se connecter", async () => {
    await payload.create({
      collection: 'users',
      data: { email: 'awa@test.bj', firstName: 'Awa', password: 'ancien-mot-de-passe', roles: ['membre'] },
    })
    const spy = sent()

    expect(await requestPasswordResetWith(payload, { email: ' AWA@test.bj ' })).toEqual({ ok: true })
    expect(spy).toHaveBeenCalledOnce()
    const mail = spy.mock.calls[0][0] as { to: string; html: string; subject: string }
    expect(mail.to).toBe('awa@test.bj')
    expect(mail.subject).toMatch(/nouveau mot de passe/)
    expect(mail.html).toContain('Bonjour Awa')

    const res = await resetPasswordWith(payload, { token: tokenIn(mail.html), password: 'nouveau-mot-de-passe' })
    expect(res).toEqual({ ok: true, email: 'awa@test.bj' })
    await expect(
      payload.login({ collection: 'users', data: { email: 'awa@test.bj', password: 'nouveau-mot-de-passe' } }),
    ).resolves.toHaveProperty('token')
    // The link works once.
    expect((await resetPasswordWith(payload, { token: tokenIn(mail.html), password: 'encore-un-autre' })).ok).toBe(false)
  })

  it("répond pareil pour un e-mail inconnu, sans rien envoyer", async () => {
    const spy = sent()
    expect(await requestPasswordResetWith(payload, { email: 'personne@test.bj' })).toEqual({ ok: true })
    expect(spy).not.toHaveBeenCalled()
  })

  it('refuse un jeton inventé et un mot de passe trop court', async () => {
    expect((await resetPasswordWith(payload, { token: 'faux', password: 'assez-long-123' })).ok).toBe(false)
    expect((await resetPasswordWith(payload, { token: 'faux', password: 'court' })).ok).toBe(false)
  })
})
