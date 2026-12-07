import type { Payload } from 'payload'
import { afterAll, beforeEach, describe, expect, it } from 'vitest'

import { processReturnTimers } from '@/jobs/processReturnTimers'
import { respondToDeliveryAs, resolveClaimAs, submitClaimAs } from '@/lib/orders/buyerReturn'
import { markDeliverySentAs } from '@/lib/orders/delivery'
import { placeOrderAs } from '@/lib/orders/placeOrder'

import { createArticle, publishArticle } from '../helpers/articles'
import { getTestPayload, resetCollections } from '../helpers/payload'
import { makeUsers } from '../helpers/users'

let payload: Payload

const at = (s: string, day = 7) => new Date(`2026-12-${String(day).padStart(2, '0')}T${s}:00Z`)
const delivery = { fullName: 'Awa Dossou', phone: '+229 97 00 00 00', address: 'Haie Vive, Cotonou' }

// A 5 000 FCFA order sent on Dec 7 at 10:00, first return notice at 16:00 (deadline Dec 9, 16:00).
async function sentOrder() {
  const { member, adminWith } = await makeUsers(payload)
  const admin = await adminWith('art@test.bj', ['articles'])
  const support = await adminWith('sav@test.bj', ['reclamations'])
  const vendeur = await member('v@test.bj')
  const acheteur = await member('a@test.bj')
  const article = await publishArticle(payload, await createArticle(payload, vendeur), vendeur, admin)
  const res = await placeOrderAs(payload, acheteur, { articleIds: [String(article.id)], delivery })
  if (!res.ok) throw new Error(res.error)
  const orderId = Number(res.orders[0].id)
  const sent = await markDeliverySentAs(payload, vendeur, orderId, at('10:00'))
  if (!sent.ok) throw new Error(sent.error)
  await processReturnTimers(payload, at('16:00'))
  return { member, support, acheteur, orderId }
}

const payouts = async (orderId: number) =>
  (await payload.find({ collection: 'payouts', where: { order: { equals: orderId } } })).docs
const order = (id: number) => payload.findByID({ collection: 'orders', id })
const claim = { motif: 'Article endommagé', description: 'Manche déchirée.', photoIds: [] }

describe('Réponse de l’acheteur, réclamations et reversements', () => {
  beforeEach(async () => {
    payload ??= await getTestPayload()
    await resetCollections(payload, ['media', 'users'])
  })
  afterAll(async () => payload?.destroy())

  it('réponse « tout est bon » → reversement immédiat de 3 500', async () => {
    const { acheteur, orderId } = await sentOrder()
    expect(await respondToDeliveryAs(payload, acheteur, orderId, 'ok')).toEqual({ ok: true })
    const [p] = await payouts(orderId)
    expect(p).toMatchObject({ amountFcfa: 3500, trigger: 'acheteur' })
    expect(await order(orderId)).toMatchObject({ payoutStatus: 'Reversement déclenché', paymentStatus: 'reversé' })
  })

  it('double clic → un seul reversement', async () => {
    const { acheteur, orderId } = await sentOrder()
    const results = await Promise.all([
      respondToDeliveryAs(payload, acheteur, orderId, 'ok'),
      respondToDeliveryAs(payload, acheteur, orderId, 'ok'),
    ])
    expect(results.filter((r) => r.ok)).toHaveLength(1)
    expect(await payouts(orderId)).toHaveLength(1)
  })

  it('48 h sans réponse → reversement automatique', async () => {
    const { orderId } = await sentOrder()
    expect(await processReturnTimers(payload, at('16:00', 9))).toMatchObject({ payouts: 0 })
    expect(await processReturnTimers(payload, at('16:15', 9))).toMatchObject({ payouts: 1 })
    expect((await payouts(orderId))[0].trigger).toBe('automatique')
  })

  it('réponse après le reversement automatique → refusée, toujours un seul reversement', async () => {
    const { acheteur, orderId } = await sentOrder()
    await processReturnTimers(payload, at('17:00', 9))
    const res = await respondToDeliveryAs(payload, acheteur, orderId, 'ok')
    expect(res).toEqual({ ok: false, error: 'Le délai de retour est terminé.' })
    expect((await submitClaimAs(payload, acheteur, { orderId, ...claim })).ok).toBe(false)
    expect(await payouts(orderId)).toHaveLength(1)
  })

  it('réclamation ouverte → pas de reversement automatique après 48 h', async () => {
    const { acheteur, orderId } = await sentOrder()
    expect(await respondToDeliveryAs(payload, acheteur, orderId, 'issue')).toEqual({ ok: true, next: 'claim_form' })
    expect(await submitClaimAs(payload, acheteur, { orderId, ...claim })).toEqual({ ok: true })
    expect(await processReturnTimers(payload, at('11:00', 10))).toMatchObject({ payouts: 0 })
    expect(await payouts(orderId)).toHaveLength(0)
    expect((await order(orderId)).payoutStatus).toBe('Suspendu (réclamation)')
  })

  it('non-réception → alerte aux admins, reversement suspendu', async () => {
    const { acheteur, support, orderId } = await sentOrder()
    expect(await respondToDeliveryAs(payload, acheteur, orderId, 'not_received')).toEqual({ ok: true })
    const alerts = await payload.find({
      collection: 'notifications',
      where: { and: [{ recipient: { equals: support.id } }, { kind: { equals: 'alerte' } }] },
    })
    expect(alerts.totalDocs).toBe(1)
    await processReturnTimers(payload, at('11:00', 10))
    expect(await payouts(orderId)).toHaveLength(0)
    expect((await order(orderId)).payoutStatus).toBe('Suspendu (non-réception)')
  })

  it('réclamation sur la commande d’un autre → refusée', async () => {
    const { member, orderId } = await sentOrder()
    const tiers = await member('tiers@test.bj')
    expect((await submitClaimAs(payload, tiers, { orderId, ...claim })).ok).toBe(false)
    expect((await submitClaimAs(payload, null, { orderId, ...claim })).ok).toBe(false)
  })

  it('motif inconnu ou description vide → refusée', async () => {
    const { acheteur, orderId } = await sentOrder()
    expect((await submitClaimAs(payload, acheteur, { ...claim, orderId, motif: 'Pas aimé' })).ok).toBe(false)
    expect((await submitClaimAs(payload, acheteur, { ...claim, orderId, description: '  ' })).ok).toBe(false)
  })

  it('l’équipe tranche : reverser au vendeur, ou rembourser 6 000 et annuler', async () => {
    const a = await sentOrder()
    await submitClaimAs(payload, a.acheteur, { orderId: a.orderId, ...claim })
    const [c] = (await payload.find({ collection: 'claims', where: { order: { equals: a.orderId } } })).docs
    expect((await resolveClaimAs(payload, a.acheteur, c.id, 'reverser')).ok).toBe(false)
    expect(await resolveClaimAs(payload, a.support, c.id, 'rembourser')).toEqual({ ok: true })
    expect(await order(a.orderId)).toMatchObject({ status: 'Annulée', paymentStatus: 'remboursé' })
    expect((await resolveClaimAs(payload, a.support, c.id, 'reverser')).ok).toBe(false)
    expect(await payouts(a.orderId)).toHaveLength(0)

    await resetCollections(payload, ['media', 'users'])
    const b = await sentOrder()
    await respondToDeliveryAs(payload, b.acheteur, b.orderId, 'not_received')
    const [alert] = (await payload.find({ collection: 'claims', where: { order: { equals: b.orderId } } })).docs
    expect(await resolveClaimAs(payload, b.support, alert.id, 'reverser')).toEqual({ ok: true })
    expect((await payouts(b.orderId))[0]).toMatchObject({ amountFcfa: 3500, trigger: 'admin' })
  })
})
