import type { Payload } from 'payload'
import { afterAll, beforeEach, describe, expect, it } from 'vitest'

import { processReturnTimers } from '@/jobs/processReturnTimers'
import { getAdminFinanceAs, getPayoutsDueAs } from '@/lib/data/admin'
import { getMyEarningsAs, getMySalesAs } from '@/lib/data/seller'
import { respondToDeliveryAs, resolveClaimAs, submitClaimAs } from '@/lib/orders/buyerReturn'
import { cancelUnavailableOrderAs } from '@/lib/orders/cancel'
import { markDeliverySentAs } from '@/lib/orders/delivery'
import { placeOrderAs } from '@/lib/orders/placeOrder'
import { markPayoutPaidAs, releasePayout } from '@/lib/payouts'

import { createArticle, publishArticle } from '../helpers/articles'
import { getTestPayload, resetCollections } from '../helpers/payload'
import { makeUsers } from '../helpers/users'

let payload: Payload

const at = (s: string, day = 7) => new Date(`2026-12-${String(day).padStart(2, '0')}T${s}:00Z`)
const delivery = { fullName: 'Awa Dossou', phone: '+229 97 00 00 00', address: 'Haie Vive, Cotonou' }

// A 5 000 FCFA order sent on Dec 7 at 10:00, first return notice at 16:00 (deadline Dec 9, 16:00).
async function sentOrder() {
  const { member, payable, adminWith } = await makeUsers(payload)
  const admin = await adminWith('art@test.bj', ['articles'])
  const support = await adminWith('sav@test.bj', ['reclamations'])
  const vendeur = await payable('v@test.bj')
  const acheteur = await member('a@test.bj')
  const article = await publishArticle(payload, await createArticle(payload, vendeur), vendeur, admin)
  const res = await placeOrderAs(payload, acheteur, { articleIds: [String(article.id)], delivery })
  if (!res.ok) throw new Error(res.error)
  const orderId = Number(res.orders[0].id)
  const sent = await markDeliverySentAs(payload, vendeur, orderId, at('10:00'))
  if (!sent.ok) throw new Error(sent.error)
  await processReturnTimers(payload, at('16:00'))
  const compta = await adminWith('compta@test.bj', ['reversements', 'commandes'])
  return { member, support, compta, vendeur, acheteur, orderId }
}

const setNumberOf = (id: number, payoutMobileMoney: string | null) =>
  payload.update({ collection: 'users', id, data: { payoutMobileMoney } })
const payouts = async (orderId: number) =>
  (await payload.find({ collection: 'payouts', where: { order: { equals: orderId } } })).docs
const order = (id: number) => payload.findByID({ collection: 'orders', id })
// `payload` whose first read of an order is followed by `during`, as if someone else acted at that instant.
const interrupted = (during: () => Promise<unknown>) => {
  let done = false
  return new Proxy(payload, {
    get(target, key) {
      const value = Reflect.get(target, key)
      if (key !== 'findByID') return typeof value === 'function' ? value.bind(target) : value
      return async (args: Parameters<Payload['findByID']>[0]) => {
        const doc = await target.findByID(args)
        if (!done && args.collection === 'orders') {
          done = true
          await during()
        }
        return doc
      }
    },
  })
}
// As if a real provider had collected the buyer's money (checkout is still simulated: 'SIM-…').
const paidForReal = (id: number) =>
  payload.update({ collection: 'orders', id, data: { paymentReference: 'REEL-1' } })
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

  it('reversement en panne après la décision → réclamation toujours ouverte, l’équipe peut réessayer', async () => {
    const { acheteur, support, orderId } = await sentOrder()
    await submitClaimAs(payload, acheteur, { orderId, ...claim })
    const [c] = (await payload.find({ collection: 'claims', where: { order: { equals: orderId } } })).docs
    const broken = new Proxy(payload, {
      get(target, key) {
        const value = Reflect.get(target, key)
        if (key !== 'create') return typeof value === 'function' ? value.bind(target) : value
        return async (args: Parameters<Payload['create']>[0]) => {
          if (args.collection === 'payouts') throw new Error('panne')
          return target.create(args)
        }
      },
    })
    await expect(resolveClaimAs(broken, support, c.id, 'reverser')).rejects.toThrow('panne')
    expect((await payload.findByID({ collection: 'claims', id: c.id })).status).toBe('ouverte')

    expect(await resolveClaimAs(payload, support, c.id, 'reverser')).toEqual({ ok: true })
    expect(await payouts(orderId)).toHaveLength(1)
    expect(await order(orderId)).toMatchObject({ payoutStatus: 'Reversement déclenché', paymentStatus: 'reversé' })
  })

  describe('vendeuse sans numéro Mobile Money', () => {
    const notices = async (id: number) =>
      (
        await payload.find({
          collection: 'notifications',
          where: { and: [{ recipient: { equals: id } }, { kind: { equals: 'reversement' } }] },
        })
      ).docs.map((n) => n.message)

    it('« tout est bon » → rien n’est payé, un seul rappel, puis payée une fois le numéro ajouté', async () => {
      const { acheteur, vendeur, orderId } = await sentOrder()
      await setNumberOf(vendeur.id, null)
      expect(await respondToDeliveryAs(payload, acheteur, orderId, 'ok')).toEqual({ ok: true })
      expect(await processReturnTimers(payload, at('17:00'))).toMatchObject({ payouts: 0 })
      expect(await payouts(orderId)).toHaveLength(0)
      expect((await order(orderId)).paymentStatus).toBe('retenu')
      expect(await notices(vendeur.id)).toEqual([expect.stringContaining('Ajoute ton numéro Mobile Money')])

      // Her space names the missing number, not the buyer, as the reason.
      const unnumbered = await payload.findByID({ collection: 'users', id: vendeur.id })
      expect(await getMyEarningsAs(payload, unnumbered)).toMatchObject({ pendingFcfa: 0, missingNumberFcfa: 3500 })
      expect((await getMySalesAs(payload, unnumbered))[0].missingNumber).toBe(true)

      await setNumberOf(vendeur.id, '+229 97 00 00 00')
      expect(await processReturnTimers(payload, at('17:15'))).toMatchObject({ payouts: 1 })
      expect(await payouts(orderId)).toHaveLength(1)
    })

    it('48 h sans réponse → payée une fois le numéro ajouté', async () => {
      const { vendeur, orderId } = await sentOrder()
      await setNumberOf(vendeur.id, null)
      expect(await processReturnTimers(payload, at('16:15', 9))).toMatchObject({ payouts: 0 })
      await setNumberOf(vendeur.id, '+229 97 00 00 00')
      expect(await processReturnTimers(payload, at('16:30', 9))).toMatchObject({ payouts: 1 })
      expect(await payouts(orderId)).toHaveLength(1)
    })

    it('décision « reverser » → refusée avec explication, réclamation toujours ouverte', async () => {
      const { acheteur, support, vendeur, orderId } = await sentOrder()
      await setNumberOf(vendeur.id, null)
      await submitClaimAs(payload, acheteur, { orderId, ...claim })
      const [c] = (await payload.find({ collection: 'claims', where: { order: { equals: orderId } } })).docs
      expect(await resolveClaimAs(payload, support, c.id, 'reverser')).toEqual({
        ok: false,
        error: expect.stringContaining('numéro Mobile Money'),
      })
      expect((await payload.findByID({ collection: 'claims', id: c.id })).status).toBe('ouverte')
      expect(await notices(vendeur.id)).toHaveLength(1)
      await setNumberOf(vendeur.id, '+229 97 00 00 00')
      expect(await resolveClaimAs(payload, support, c.id, 'reverser')).toEqual({ ok: true })
      expect(await payouts(orderId)).toHaveLength(1)
    })
  })

  it('remboursée au même instant → la vendeuse n’est pas à payer', async () => {
    const { acheteur, compta, vendeur, orderId } = await sentOrder()
    await setNumberOf(vendeur.id, null)
    await respondToDeliveryAs(payload, acheteur, orderId, 'ok')
    await setNumberOf(vendeur.id, '+229 97 00 00 00')
    const racing = interrupted(() => cancelUnavailableOrderAs(payload, compta, orderId))
    expect(await releasePayout(racing, orderId, 'acheteur')).not.toBe('released')
    expect(await payouts(orderId)).toHaveLength(0)
    expect(await order(orderId)).toMatchObject({ status: 'Annulée', paymentStatus: 'remboursé' })
  })

  it('commande passée à « Livrée » par l’équipe → toujours confirmée après 48 h', async () => {
    const { orderId } = await sentOrder()
    await payload.update({ collection: 'orders', id: orderId, data: { status: 'Livrée' } })
    expect(await processReturnTimers(payload, at('16:15', 9))).toMatchObject({ payouts: 1 })
  })

  it('commande « Livrée » → l’acheteuse peut encore confirmer, signaler ou réclamer', async () => {
    for (const choice of ['ok', 'not_received', 'issue'] as const) {
      await resetCollections(payload, ['media', 'users'])
      const { acheteur, orderId } = await sentOrder()
      await payload.update({ collection: 'orders', id: orderId, data: { status: 'Livrée' } })
      expect((await respondToDeliveryAs(payload, acheteur, orderId, choice)).ok).toBe(true)
      if (choice === 'issue') expect(await submitClaimAs(payload, acheteur, { orderId, ...claim })).toEqual({ ok: true })
      expect((await order(orderId)).buyerReturnChoice).toBe(choice)
    }
  })

  it('paiement test → signalé à l’équipe, jamais notable comme envoyé', async () => {
    const { acheteur, compta, orderId } = await sentOrder()
    await respondToDeliveryAs(payload, acheteur, orderId, 'ok')
    const [due] = await getPayoutsDueAs(payload, compta)
    expect(due.test).toBe(true)
    expect(await markPayoutPaidAs(payload, compta, due.id)).toEqual({ ok: false, error: 'Paiement test : rien à envoyer.' })
    expect(await getPayoutsDueAs(payload, compta)).toHaveLength(1)
    const { docs } = await payload.find({ collection: 'notifications', where: { recipient: { equals: compta.id } } })
    expect(docs.map((n) => n.message)).toEqual([expect.stringContaining('ne rien envoyer')])
  })

  it('liste « À payer » : numéro et montant, envoi noté une seule fois, réservée à la permission', async () => {
    const { acheteur, support, compta, vendeur, orderId } = await sentOrder()
    await paidForReal(orderId)
    await respondToDeliveryAs(payload, acheteur, orderId, 'ok')
    const told = async (id: number) =>
      (
        await payload.find({
          collection: 'notifications',
          where: { and: [{ recipient: { equals: id } }, { kind: { equals: 'reversement' } }] },
        })
      ).docs.map((n) => n.message)
    expect(await told(vendeur.id)).toEqual([expect.stringContaining('Footoovine va t’envoyer 3500 FCFA')])
    expect(await told(compta.id)).toEqual([expect.stringContaining('Vendeur(se) à payer : 3500 FCFA')])

    const [due] = await getPayoutsDueAs(payload, compta)
    expect(due).toMatchObject({ mobileMoney: '+229 97 00 00 00', amountFcfa: 3500, test: false })
    expect(await getAdminFinanceAs(payload, compta)).toMatchObject({ toPayFcfa: 3500, paidFcfa: 0 })
    await expect(getPayoutsDueAs(payload, support)).rejects.toThrow()
    for (const user of [null, vendeur, support]) {
      expect((await markPayoutPaidAs(payload, user, due.id)).ok).toBe(false)
    }

    const clicks = await Promise.all([1, 2].map(() => markPayoutPaidAs(payload, compta, due.id, ' MTN-123 ')))
    expect(clicks.filter((r) => r.ok)).toHaveLength(1)
    expect((await payouts(orderId))[0]).toMatchObject({ reference: 'MTN-123', paidBy: { id: compta.id } })
    expect(await getPayoutsDueAs(payload, compta)).toEqual([])
    expect(await getAdminFinanceAs(payload, compta)).toMatchObject({ toPayFcfa: 0, paidFcfa: 3500 })
    expect(await told(vendeur.id)).toHaveLength(1)
  })
})
