import { afterEach, describe, expect, it, vi } from 'vitest'

import { verifyTurnstile } from '@/lib/turnstile'

const reply = (body: unknown) => vi.fn(async () => new Response(JSON.stringify(body)))

describe('verifyTurnstile', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  })

  it('sans clé secrète, la vérification est coupée', async () => {
    vi.stubEnv('TURNSTILE_SECRET_KEY', '')
    expect(await verifyTurnstile(undefined)).toBe(true)
  })

  it('envoie le jeton et l’IP à Cloudflare et suit sa réponse', async () => {
    vi.stubEnv('TURNSTILE_SECRET_KEY', 'secret')
    const fetch = reply({ success: true })
    vi.stubGlobal('fetch', fetch)
    expect(await verifyTurnstile('jeton', '1.2.3.4')).toBe(true)
    const body = (fetch.mock.calls[0] as unknown as [string, RequestInit])[1].body as URLSearchParams
    expect(Object.fromEntries(body)).toEqual({ secret: 'secret', response: 'jeton', remoteip: '1.2.3.4' })

    vi.stubGlobal('fetch', reply({ success: false, 'error-codes': ['invalid-input-response'] }))
    expect(await verifyTurnstile('jeton')).toBe(false)
  })

  it('refuse sans jeton, et quand Cloudflare ne répond pas', async () => {
    vi.stubEnv('TURNSTILE_SECRET_KEY', 'secret')
    const fetch = reply({ success: true })
    vi.stubGlobal('fetch', fetch)
    expect(await verifyTurnstile('')).toBe(false)
    expect(await verifyTurnstile(42)).toBe(false)
    expect(fetch).not.toHaveBeenCalled()

    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('réseau') }))
    vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(await verifyTurnstile('jeton')).toBe(false)
  })
})
