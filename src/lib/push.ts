// ".js": this file is also loaded outside Next (migrations, seed, Playwright), where bare 'next/server' does not resolve.
import { after } from 'next/server.js'
import type { Payload } from 'payload'
import { sendNotification } from 'web-push'

import { siteUrl } from '@/lib/site'
import type { User } from '@/payload-types'

type Result = { ok: true } | { ok: false; error: string }

// The server posts to the endpoint the browser gives us: only the browsers' own push services are allowed.
const PUSH_HOSTS =
  /^(fcm\.googleapis\.com|jmt17\.google\.com|([a-z0-9-]+\.)*push\.services\.mozilla\.com|([a-z0-9-]+\.)*push\.apple\.com|([a-z0-9-]+\.)*notify\.windows\.com)$/
const MAX_DEVICES = 10

const idOf = (v: unknown) => (v && typeof v === 'object' && 'id' in v ? v.id : v)

// Empty when the keys are missing: the site then works with the bell only.
export const vapidPublicKey = () =>
  process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY ? process.env.VAPID_PUBLIC_KEY : ''

function parseSubscription(input: unknown) {
  const sub = input as { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } } | null
  const { endpoint, keys } = sub ?? {}
  if (typeof endpoint !== 'string' || endpoint.length > 1000 || !URL.canParse(endpoint)) return null
  const url = new URL(endpoint)
  if (url.protocol !== 'https:' || url.port || url.username || !PUSH_HOSTS.test(url.hostname)) return null
  const { p256dh, auth } = keys ?? {}
  if (typeof p256dh !== 'string' || !/^[\w-]{87}=?$/.test(p256dh)) return null
  if (typeof auth !== 'string' || !/^[\w-]{22}(==)?$/.test(auth)) return null
  return { endpoint, p256dh, auth }
}

// A shared phone has one endpoint: it always belongs to the last member who signed in on it.
export async function savePushSubscriptionAs(payload: Payload, user: User | null, input: unknown): Promise<Result> {
  if (!user) return { ok: false, error: 'Connecte-toi pour activer les notifications.' }
  const sub = parseSubscription(input)
  if (!sub) return { ok: false, error: 'Ce navigateur ne permet pas les notifications.' }
  const data = { ...sub, user: user.id }
  const where = { endpoint: { equals: sub.endpoint } }
  const updated = await payload.update({ collection: 'push-subscriptions', where, data })
  if (updated.docs.length === 0) {
    try {
      await payload.create({ collection: 'push-subscriptions', data })
    } catch (error) {
      // A double tap raced us: the unique endpoint already holds the row.
      if ((await payload.update({ collection: 'push-subscriptions', where, data })).docs.length === 0) throw error
    }
  }
  const { docs } = await payload.find({
    collection: 'push-subscriptions',
    where: { user: { equals: user.id } },
    sort: '-updatedAt',
    pagination: false,
    depth: 0,
  })
  const extra = docs.slice(MAX_DEVICES).map((d) => d.id)
  if (extra.length > 0) await payload.delete({ collection: 'push-subscriptions', where: { id: { in: extra } } })
  return { ok: true }
}

export async function deletePushSubscriptionAs(payload: Payload, user: User | null, endpoint: unknown): Promise<Result> {
  if (!user || typeof endpoint !== 'string') return { ok: false, error: 'Connecte-toi.' }
  await payload.delete({
    collection: 'push-subscriptions',
    where: { and: [{ user: { equals: user.id } }, { endpoint: { equals: endpoint } }] },
  })
  return { ok: true }
}

// Called while the notification may still be in an open transaction, so the push leaves later.
export function schedulePush(payload: Payload, notificationId: number) {
  if (!vapidPublicKey()) return
  const send = () => sendPush(payload, notificationId).catch((err) => console.error('Notification push', err))
  try {
    after(send)
  } catch {
    // shortcut: outside a web request (Payload's built-in cron, never used on Vercel) there is no after():
    // 5 s leaves the transaction time to commit. Use an outbox if pushes must survive a restart.
    setTimeout(send, 5000).unref()
  }
}

// Reads the notification back outside the transaction: rolled back means not found, so nothing is sent.
export async function sendPush(payload: Payload, notificationId: number) {
  const notice = await payload.findByID({
    collection: 'notifications',
    id: notificationId,
    depth: 0,
    disableErrors: true,
  })
  if (!notice) return
  const { docs } = await payload.find({
    collection: 'push-subscriptions',
    where: { user: { equals: idOf(notice.recipient) } },
    pagination: false,
    depth: 0,
  })
  if (docs.length === 0) return
  const site = siteUrl()
  const body = JSON.stringify({ id: notice.id, message: notice.message.slice(0, 500), link: notice.link || '/' })
  await Promise.all(
    docs.map(async (d) => {
      try {
        await sendNotification({ endpoint: d.endpoint, keys: { p256dh: d.p256dh, auth: d.auth } }, body, {
          TTL: 48 * 3600,
          timeout: 10_000,
          vapidDetails: {
            // Push services want an https or mailto contact; local dev has neither.
            subject: site.startsWith('https://') ? site : 'mailto:dev@footoovine.invalid',
            publicKey: process.env.VAPID_PUBLIC_KEY!,
            privateKey: process.env.VAPID_PRIVATE_KEY!,
          },
        })
      } catch (error) {
        const status = (error as { statusCode?: number }).statusCode
        // Gone: the app was removed or the permission withdrawn.
        if (status === 404 || status === 410) await payload.delete({ collection: 'push-subscriptions', id: d.id })
        else console.error(`Notification push refusée (${status ?? (error as Error).message})`)
      }
    }),
  )
}
