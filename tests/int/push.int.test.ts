import type { Payload } from 'payload'
import { createLocalReq } from 'payload'
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { notifyUser } from '@/lib/notify'
import { deletePushSubscriptionAs, savePushSubscriptionAs, sendPush } from '@/lib/push'
import { withTransaction } from '@/lib/transaction'

import { getTestPayload, resetCollections } from '../helpers/payload'
import { makeUsers } from '../helpers/users'

const { sendNotification, scheduled } = vi.hoisted(() => ({
  sendNotification: vi.fn(),
  scheduled: [] as (() => Promise<void>)[],
}))
vi.mock('web-push', () => ({ sendNotification }))
// after(): keep the callback, to run it once the "response" is finished.
vi.mock('next/server.js', () => ({ after: (fn: () => Promise<void>) => scheduled.push(fn) }))

const device = (name: string, host = 'fcm.googleapis.com') => ({
  endpoint: `https://${host}/fcm/send/${name}`,
  keys: { p256dh: 'B'.repeat(87), auth: 'a'.repeat(22) },
})

let payload: Payload
const devices = () => payload.find({ collection: 'push-subscriptions', depth: 0, pagination: false })
const flush = async () => {
  for (const fn of scheduled.splice(0)) await fn()
}

beforeEach(async () => {
  vi.stubEnv('VAPID_PUBLIC_KEY', 'publique')
  vi.stubEnv('VAPID_PRIVATE_KEY', 'privée')
  sendNotification.mockReset().mockResolvedValue({})
  payload ??= await getTestPayload()
  await resetCollections(payload, ['push-subscriptions', 'users'])
  scheduled.length = 0
})
afterAll(async () => {
  vi.unstubAllEnvs()
  await payload?.destroy()
})

describe('Notifications push', () => {
  it('refuse un visiteur, une adresse hors des services de notification et des clés invalides', async () => {
    const { chef } = await makeUsers(payload)
    expect((await savePushSubscriptionAs(payload, null, device('a'))).ok).toBe(false)
    const bad = [
      null,
      {},
      device('a', 'localhost'),
      device('a', '169.254.169.254'),
      device('a', 'fcm.googleapis.com.pirate.bj'),
      device('a', 'fcm.googleapis.com:8080'),
      { ...device('a'), endpoint: 'http://fcm.googleapis.com/x' },
      { ...device('a'), keys: { p256dh: 'court', auth: 'court' } },
    ]
    for (const input of bad) expect((await savePushSubscriptionAs(payload, chef, input)).ok).toBe(false)
    for (const host of ['updates.push.services.mozilla.com', 'web.push.apple.com', 'wns2-par02p.notify.windows.com'])
      expect((await savePushSubscriptionAs(payload, chef, device('a', host))).ok).toBe(true)
    await expect(payload.find({ collection: 'push-subscriptions', user: chef, overrideAccess: false })).rejects.toThrow()
  })

  it('un téléphone partagé suit le dernier compte ; seul ce compte peut le retirer', async () => {
    const { chef, member } = await makeUsers(payload)
    const awa = await member('awa@test.bj')
    await savePushSubscriptionAs(payload, chef, device('a'))
    await savePushSubscriptionAs(payload, awa, device('a'))
    expect((await devices()).docs.map((d) => d.user)).toEqual([awa.id])
    await deletePushSubscriptionAs(payload, chef, device('a').endpoint)
    expect((await devices()).totalDocs).toBe(1)
    await deletePushSubscriptionAs(payload, awa, device('a').endpoint)
    expect((await devices()).totalDocs).toBe(0)
  })

  it('garde 10 appareils au plus, et la suppression du compte reste possible', async () => {
    const { member } = await makeUsers(payload)
    const awa = await member('awa@test.bj')
    for (let i = 0; i < 12; i++) await savePushSubscriptionAs(payload, awa, device(`d${i}`))
    const kept = (await devices()).docs.map((d) => d.endpoint)
    expect(kept).toHaveLength(10)
    expect(kept).toContain(device('d11').endpoint)
    expect(kept).not.toContain(device('d0').endpoint)
    await payload.delete({ collection: 'users', id: awa.id })
  })

  it('envoie à tous les appareils du destinataire seulement, et oublie un appareil disparu', async () => {
    const { chef, member } = await makeUsers(payload)
    const awa = await member('awa@test.bj')
    await savePushSubscriptionAs(payload, awa, device('a'))
    await savePushSubscriptionAs(payload, awa, device('mort'))
    await savePushSubscriptionAs(payload, chef, device('chef'))
    sendNotification.mockImplementation(async (sub: { endpoint: string }) => {
      if (sub.endpoint.endsWith('mort')) throw Object.assign(new Error('Gone'), { statusCode: 410 })
    })
    await notifyUser(await createLocalReq({}, payload), awa.id, { kind: 'commande', message: 'Bonjour', link: '/panier' })
    expect(sendNotification).not.toHaveBeenCalled()
    await flush()
    expect(sendNotification.mock.calls.map(([s]) => s.endpoint).sort()).toEqual([device('a').endpoint, device('mort').endpoint])
    expect(JSON.parse(sendNotification.mock.calls[0][1])).toMatchObject({ message: 'Bonjour', link: '/panier' })
    expect((await devices()).docs.map((d) => d.endpoint).sort()).toEqual([device('a').endpoint, device('chef').endpoint])
  })

  it('une panne passagère ne supprime pas l’appareil et ne casse rien', async () => {
    const { chef } = await makeUsers(payload)
    await savePushSubscriptionAs(payload, chef, device('a'))
    sendNotification.mockRejectedValue(Object.assign(new Error('Indisponible'), { statusCode: 503 }))
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    const n = await payload.create({ collection: 'notifications', data: { recipient: chef.id, kind: 'alerte', message: 'x' } })
    await sendPush(payload, n.id)
    log.mockRestore()
    expect((await devices()).totalDocs).toBe(1)
  })

  it('n’envoie rien si l’opération est annulée', async () => {
    const { chef } = await makeUsers(payload)
    await savePushSubscriptionAs(payload, chef, device('a'))
    await expect(
      withTransaction(payload, async (req) => {
        await notifyUser(req, chef.id, { kind: 'commande', message: 'Commande confirmée' })
        throw new Error('paiement refusé')
      }),
    ).rejects.toThrow('paiement refusé')
    expect(scheduled).toHaveLength(1)
    await flush()
    expect(sendNotification).not.toHaveBeenCalled()
  })

  it('sans clés VAPID, seule la cloche fonctionne', async () => {
    vi.stubEnv('VAPID_PRIVATE_KEY', '')
    const { chef } = await makeUsers(payload)
    await notifyUser(await createLocalReq({}, payload), chef.id, { kind: 'alerte', message: 'x' })
    expect(scheduled).toHaveLength(0)
    expect((await payload.count({ collection: 'notifications' })).totalDocs).toBe(1)
  })
})
