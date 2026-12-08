import { headers } from 'next/headers'

const VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify'

export const CAPTCHA_ERROR = 'La vérification anti-robot a échoué. Recharge la page et réessaie.'

let warned = false

// Cloudflare Turnstile, checked on the server. Off while TURNSTILE_SECRET_KEY is empty (tests);
// production must set it. Any network or parsing failure counts as a failed check.
export async function verifyTurnstile(token: unknown, ip?: string | null): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY
  if (!secret) {
    if (process.env.NODE_ENV === 'production' && !warned) {
      warned = true
      console.warn('TURNSTILE_SECRET_KEY vide : l’inscription et les réclamations ne sont pas protégées.')
    }
    return true
  }
  if (typeof token !== 'string' || !token || token.length > 2048) return false
  const body = new URLSearchParams({ secret, response: token })
  if (ip) body.set('remoteip', ip)
  try {
    const res = await fetch(VERIFY_URL, { method: 'POST', body, signal: AbortSignal.timeout(5000) })
    const data = (await res.json()) as { success?: unknown }
    return data.success === true
  } catch (err) {
    console.error('Turnstile : vérification impossible', err)
    return false
  }
}

// For server actions: reads the visitor's IP from the proxy headers.
export async function checkTurnstile(token: unknown): Promise<boolean> {
  const h = await headers()
  const ip = h.get('cf-connecting-ip') ?? h.get('x-forwarded-for')?.split(',')[0]?.trim()
  return verifyTurnstile(token, ip)
}
