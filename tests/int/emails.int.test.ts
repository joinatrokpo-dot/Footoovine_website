import type { Payload } from 'payload'
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { reviewSubmissionAs } from '@/lib/admin'
import { placeOrderAs } from '@/lib/orders/placeOrder'

import { createArticle, publishArticle } from '../helpers/articles'
import { getTestPayload, resetCollections } from '../helpers/payload'
import { makeUsers } from '../helpers/users'

let payload: Payload


describe('E-mails aux membres', () => {
  beforeEach(async () => {
    payload ??= await getTestPayload()
    await resetCollections(payload, ['logins', 'media', 'users'])
    vi.restoreAllMocks()
  })
  afterAll(async () => payload?.destroy())

  const spy = () => vi.spyOn(payload, 'sendEmail').mockResolvedValue(undefined)
  const mails = (s: ReturnType<typeof spy>) =>
    s.mock.calls.map((c) => c[0] as { to: string; subject: string; html: string })

  it('bienvenue à la première connexion seulement, jamais pour l’équipe', async () => {
    const { member, adminWith } = await makeUsers(payload)
    await member('awa@test.bj')
    await adminWith('team@test.bj', ['articles'])
    const s = spy()
    const login = (email: string) =>
      payload.login({ collection: 'users', data: { email, password: 'motdepasse-test-123' } })
    await login('awa@test.bj')
    await login('awa@test.bj')
    await login('team@test.bj')
    const welcome = mails(s).filter((m) => m.subject === 'Bienvenue sur Footoovine')
    expect(welcome.map((m) => m.to)).toEqual(['awa@test.bj'])
  })

  it('le vendeur est prévenu quand son article est accepté puis publié', async () => {
    const { member, adminWith } = await makeUsers(payload)
    const admin = await adminWith('art@test.bj', ['articles'])
    const vendeur = await member('v@test.bj')
    const article = await createArticle(payload, vendeur, { title: 'Robe <lilas>' })
    const s = spy()
    expect(await reviewSubmissionAs(payload, admin, article.id, 'accepter')).toEqual({ ok: true })
    await payload.update({ collection: 'articles', id: article.id, data: { description: 'Annonce finale.' }, user: vendeur, overrideAccess: false })
    await payload.update({ collection: 'users', id: vendeur.id, data: { identityStatus: 'vérifiée' } })
    expect(await reviewSubmissionAs(payload, admin, article.id, 'publier')).toEqual({ ok: true })
    // A refused decision (already published) sends nothing.
    expect((await reviewSubmissionAs(payload, admin, article.id, 'accepter')).ok).toBe(false)
    const toSeller = mails(s).filter((m) => m.to === 'v@test.bj')
    expect(toSeller.map((m) => m.subject)).toEqual(['Ton article est accepté', 'Ton article est en ligne'])
    expect(toSeller[1].html).toContain('Robe &lt;lilas&gt;')
  })

  it('le client reçoit la confirmation quand son panier est validé, sans frais de livraison', async () => {
    const { member, adminWith } = await makeUsers(payload)
    const admin = await adminWith('art@test.bj', ['articles'])
    const vendeur = await member('v@test.bj')
    const acheteur = await member('a@test.bj')
    const article = await publishArticle(payload, await createArticle(payload, vendeur, { title: 'Chemise' }), vendeur, admin)
    const s = spy()
    const res = await placeOrderAs(payload, acheteur, {
      articleIds: [String(article.id)],
      delivery: { fullName: 'Awa Dossou', phone: '+229 97 00 00 00', address: 'Haie Vive, Cotonou' },
    })
    expect(res.ok).toBe(true)
    const [mail] = mails(s).filter((m) => m.to === 'a@test.bj')
    expect(mail.subject).toBe('Ta commande Footoovine est confirmée')
    expect(mail.html).toContain('Chemise')
    expect(mail.html).not.toMatch(/livreur|frais/i)
  })

  it('pas de bienvenue pour un compte créé avant le comptage des connexions', async () => {
    const { member } = await makeUsers(payload)
    const old = await member('ancien@test.bj')
    await payload.update({ collection: 'users', id: old.id, data: { createdAt: '2026-11-01T00:00:00.000Z' } })
    const s = spy()
    await payload.login({ collection: 'users', data: { email: 'ancien@test.bj', password: 'motdepasse-test-123' } })
    expect(mails(s).filter((m) => m.subject === 'Bienvenue sur Footoovine')).toHaveLength(0)
  })

  it('l’e-mail de mot de passe oublié a le style Footoovine', async () => {
    const { member } = await makeUsers(payload)
    await member('oubli@test.bj')
    // Payload sends this one through payload.email directly.
    const s = vi.spyOn(payload.email, 'sendEmail').mockResolvedValue(undefined)
    await payload.forgotPassword({ collection: 'users', data: { email: 'oubli@test.bj' } })
    const mail = s.mock.calls[0][0] as { html: string }
    expect(mail.html).toContain('#4B4163')
    expect(mail.html).toContain('/mot-de-passe/nouveau?token=')
  })

  it('un échec d’envoi ne bloque pas la connexion', async () => {
    const { member } = await makeUsers(payload)
    await member('zoe@test.bj')
    vi.spyOn(payload, 'sendEmail').mockRejectedValue(new Error('SMTP en panne'))
    const res = await payload.login({ collection: 'users', data: { email: 'zoe@test.bj', password: 'motdepasse-test-123' } })
    expect(res.token).toBeTruthy()
  })
})
