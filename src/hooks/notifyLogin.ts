import type { CollectionAfterLoginHook } from 'payload'

import type { User } from '@/payload-types'

let warned = false

// Every sign-in (site or /cms) is posted to n8n, which sends the e-mail. Never blocks or fails the login.
// The webhook checks x-footoovine-secret (it can send e-mails): without the secret, nothing is posted.
export const notifyLogin: CollectionAfterLoginHook<User> = ({ req, user }) => {
  const url = process.env.N8N_LOGIN_WEBHOOK_URL
  const secret = process.env.N8N_WEBHOOK_SECRET
  if (!url) return
  if (!secret) {
    if (!warned) console.warn('N8N_WEBHOOK_SECRET vide : e-mail de connexion non envoyé.')
    warned = true
    return
  }
  const h = req.headers
  const headers = { 'content-type': 'application/json', 'x-footoovine-secret': secret }
  void fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      event: 'login',
      email: user.email,
      firstName: user.firstName ?? '',
      at: new Date().toISOString(),
      ip: h.get('cf-connecting-ip') ?? h.get('x-forwarded-for')?.split(',')[0]?.trim() ?? null,
      userAgent: h.get('user-agent')?.slice(0, 300) ?? null,
    }),
    signal: AbortSignal.timeout(5000),
  })
    .then((res) => {
      if (!res.ok) console.error(`Webhook de connexion n8n : ${res.status} ${res.statusText}`)
    })
    .catch((err) => console.error('Webhook de connexion n8n injoignable', err))
}
