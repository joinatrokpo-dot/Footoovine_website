import type { Payload } from 'payload'
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { processLateShipments } from '@/jobs/processReturnTimers'
import { cancelUnavailableOrderAs } from '@/lib/orders/cancel'
import { markDeliverySentAs } from '@/lib/orders/delivery'
import { placeOrderAs } from '@/lib/orders/placeOrder'

import { createArticle, publishArticle } from '../helpers/articles'
import { getTestPayload, resetCollections } from '../helpers/payload'
import { makeUsers } from '../helpers/users'

let payload: Payload

const delivery = { fullName: 'Awa Dossou', phone: '+229 97 00 00 00', address: 'Haie Vive, Cotonou' }

// A paid order, not handed to the courier yet; `after(h)` is the clock h hours after payment.
async function paidOrder() {
  const { member, payable, adminWith } = await makeUsers(payload)
  const admin = await adminWith('art@test.bj', ['articles'])
  const equipe = await adminWith('cmd@test.bj', ['commandes'])
  const vendeur = await payable('v@test.bj')
  const acheteur = await member('a@test.bj')
  const article = await publishArticle(payload, await createArticle(payload, vendeur), vendeur, admin)
  const res = await placeOrderAs(payload, acheteur, { articleIds: [String(article.id)], delivery })
  if (!res.ok) throw new Error(res.error)
  const orderId = Number(res.orders[0].id)
  const { createdAt } = await payload.findByID({ collection: 'orders', id: orderId })
  const after = (h: number) => new Date(new Date(createdAt).getTime() + h * 60 * 60 * 1000)
  return { vendeur, equipe, orderId, after, adminWith, payable, member }
}

const notices = async (userId: number) =>
  (
    await payload.find({
      collection: 'notifications',
      where: { and: [{ recipient: { equals: userId } }, { kind: { equals: 'relance_envoi' } }] },
      sort: 'createdAt',
      limit: 100,
    })
  ).docs

describe('Relance du vendeur qui tarde à envoyer', () => {
  beforeEach(async () => {
    payload ??= await getTestPayload()
    await resetCollections(payload, ['media', 'users'])
    vi.restoreAllMocks()
  })
  afterAll(async () => payload?.destroy())

  it('rien avant 24 h, relance à 24 h puis toutes les 24 h, équipe alertée une fois à 48 h', async () => {
    const { vendeur, equipe, orderId, after } = await paidOrder()
    const mail = vi.spyOn(payload, 'sendEmail').mockResolvedValue(undefined)

    expect(await processLateShipments(payload, after(23.9))).toEqual({ sellerReminders: 0, teamAlerts: 0 })
    expect(await processLateShipments(payload, after(24))).toEqual({ sellerReminders: 1, teamAlerts: 0 })
    // The next runs (every 15 min) do not repeat it.
    expect(await processLateShipments(payload, after(24.25))).toEqual({ sellerReminders: 0, teamAlerts: 0 })
    expect(await processLateShipments(payload, after(47.9))).toEqual({ sellerReminders: 0, teamAlerts: 0 })
    expect(await processLateShipments(payload, after(48))).toEqual({ sellerReminders: 1, teamAlerts: 1 })
    expect(await processLateShipments(payload, after(60))).toEqual({ sellerReminders: 0, teamAlerts: 0 })

    const [first] = await notices(vendeur.id)
    expect(first).toMatchObject({ link: `/compte/vendeur/commandes/${orderId}` })
    expect(first.message).toContain('il y a 24 h')
    expect(await notices(vendeur.id)).toHaveLength(2)
    expect(await notices(equipe.id)).toHaveLength(1)
    const sent = mail.mock.calls.map((c) => c[0] as { to: string; subject: string })
    expect(sent.map((m) => m.to)).toEqual(['v@test.bj', 'v@test.bj'])
  })

  it('plus aucune relance une fois le colis remis au livreur', async () => {
    const { vendeur, orderId, after } = await paidOrder()
    vi.spyOn(payload, 'sendEmail').mockResolvedValue(undefined)
    expect((await markDeliverySentAs(payload, vendeur, orderId, after(10))).ok).toBe(true)
    expect(await processLateShipments(payload, after(72))).toEqual({ sellerReminders: 0, teamAlerts: 0 })
    expect(await notices(vendeur.id)).toHaveLength(0)
  })

  it('aucune relance pour une commande annulée', async () => {
    const { vendeur, orderId, after, adminWith } = await paidOrder()
    vi.spyOn(payload, 'sendEmail').mockResolvedValue(undefined)
    const ops = await adminWith('ops@test.bj', ['commandes'])
    expect((await cancelUnavailableOrderAs(payload, ops, orderId)).ok).toBe(true)
    expect(await processLateShipments(payload, after(72))).toEqual({ sellerReminders: 0, teamAlerts: 0 })
    expect(await notices(vendeur.id)).toHaveLength(0)
  })

  it('une commande en erreur ne bloque pas les autres, et elle est relancée au passage suivant', async () => {
    const { after, adminWith, payable, member } = await paidOrder()
    vi.spyOn(payload, 'sendEmail').mockResolvedValue(undefined)
    const vendeur2 = await payable('v2@test.bj')
    const art = await adminWith('art2@test.bj', ['articles'])
    const article = await publishArticle(payload, await createArticle(payload, vendeur2), vendeur2, art)
    const res = await placeOrderAs(payload, await member('a2@test.bj'), { articleIds: [String(article.id)], delivery })
    if (!res.ok) throw new Error(res.error)

    const create = payload.create.bind(payload)
    let failed = false
    vi.spyOn(payload, 'create').mockImplementation(((args: Parameters<Payload['create']>[0]) => {
      if (args.collection === 'notifications' && !failed) {
        failed = true
        throw new Error('panne simulée')
      }
      return create(args)
    }) as Payload['create'])
    expect(await processLateShipments(payload, after(25))).toEqual({ sellerReminders: 1, teamAlerts: 0 })
    expect(await processLateShipments(payload, after(25.25))).toEqual({ sellerReminders: 1, teamAlerts: 0 })
  })

  it('tâche arrêtée 3 jours : une seule relance au retour, pas trois', async () => {
    const { vendeur, after } = await paidOrder()
    vi.spyOn(payload, 'sendEmail').mockResolvedValue(undefined)
    expect(await processLateShipments(payload, after(72))).toEqual({ sellerReminders: 1, teamAlerts: 1 })
    expect(await processLateShipments(payload, after(72.25))).toEqual({ sellerReminders: 0, teamAlerts: 0 })
    expect(await notices(vendeur.id)).toHaveLength(1)
  })
})
