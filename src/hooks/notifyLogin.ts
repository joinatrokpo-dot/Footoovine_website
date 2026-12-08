import type { CollectionAfterLoginHook } from 'payload'

import type { User } from '@/payload-types'

// Every sign-in (site or /cms) is posted to n8n, which sends the e-mail. Never blocks or fails the login.
export const notifyLogin: CollectionAfterLoginHook<User> = ({ req, user }) => {
  const url = process.env.N8N_LOGIN_WEBHOOK_URL
  if (!url) return
  const h = req.headers
  const headers: Record<string, string> = { 'content-type': 'application/json' }
  if (process.env.N8N_WEBHOOK_SECRET) headers['x-footoovine-secret'] = process.env.N8N_WEBHOOK_SECRET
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
