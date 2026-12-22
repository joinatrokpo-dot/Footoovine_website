import { sql } from '@payloadcms/db-postgres'
import { expect, test, type Browser, type Page } from '@playwright/test'
import type { Payload } from 'payload'

import {
  E2E_ADMIN_EMAIL,
  E2E_ADMIN_PASSWORD,
  E2E_DATABASE_URL,
  E2E_DEMO_PASSWORD,
  E2E_MEDIA_DIR,
} from './globalSetup'

// After « Livraison envoyée », the buyer can only answer once 6 h have passed (CDC §7):
// the tests move the sending date back in the database instead of waiting.

let payload: Payload | undefined

async function db(): Promise<Payload> {
  if (payload) return payload
  process.env.DATABASE_URL = E2E_DATABASE_URL
  process.env.MEDIA_DIR = E2E_MEDIA_DIR
  const [{ default: config }, { getPayload }] = await Promise.all([
    import('@payload-config'),
    import('payload'),
  ])
  payload = await getPayload({ config })
  return payload
}

test.afterAll(async () => {
  await payload?.destroy()
})

const sellerEmail = (label: string) => `${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}@demo.footoovine.local`

async function login(browser: Browser, email: string, password: string, next: string): Promise<Page> {
  const page = await (await browser.newContext()).newPage()
  await page.goto(`/connexion?next=${encodeURIComponent(next)}`)
  await page.getByLabel('Adresse e-mail').fill(email)
  await page.getByLabel('Mot de passe', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Se connecter' }).click()
  await expect(page).toHaveURL(new RegExp(`${next}$`))
  return page
}

// A new buyer account buys `title`; returns the order id shown in « Mes achats ».
async function buy(page: Page, title: string): Promise<number> {
  await page.goto('/inscription')
  await page.getByLabel('Prénom').fill('Koffi')
  await page.getByLabel('Nom', { exact: true }).fill('Agossou')
  await page.getByLabel('Adresse e-mail').fill(`koffi.e2e.${Date.now()}@test.bj`)
  await page.getByLabel('Téléphone').fill('+229 97 44 55 66')
  await page.getByLabel(/^Mot de passe \(/).fill('MotDePasse123!')
  await page.getByLabel('Confirme le mot de passe').fill('MotDePasse123!')
  await page.getByRole('button', { name: 'Créer mon compte' }).click()
  await expect(page).toHaveURL(/\/(bienvenue)?$/)

  await page.goto('/catalogue')
  await page.getByRole('link', { name: title }).first().click()
  await page.getByRole('button', { name: 'Acheter' }).click()
  await expect(page).toHaveURL(/\/panier/)
  await page.getByLabel('Nom et prénom').fill('Koffi Agossou')
  await page.getByLabel('Téléphone').fill('+229 97 44 55 66')
  await page.getByLabel('Adresse ou lieu de livraison').fill('Fidjrossè, Cotonou')
  await page.getByRole('button', { name: 'Commander' }).click()
  await expect(page).toHaveURL(/\/compte\/acheteur/)

  const card = orderCard(page, title)
  const text = await card.getByText(/Commande #\d+/).textContent()
  return Number(text!.match(/#(\d+)/)![1])
}

const orderCard = (page: Page, title: string) => page.locator('[id^="commande-"]').filter({ hasText: title })

async function sendAndWait6Hours(browser: Browser, sellerLabel: string, orderId: number): Promise<Page> {
  const seller = await login(browser, sellerEmail(sellerLabel), E2E_DEMO_PASSWORD, '/compte/vendeur')
  // These demo sellers have this one sale only.
  await seller.getByRole('button', { name: 'Livraison envoyée' }).click()
  await expect(seller.getByText('Colis remis au livreur')).toBeVisible()

  const p = await db()
  await p.db.drizzle.execute(
    sql`UPDATE orders SET delivery_sent_at = now() - interval '7 hours' WHERE id = ${orderId}`,
  )
  return seller
}

const payoutsOf = async (orderId: number) =>
  (await (await db()).find({ collection: 'payouts', where: { order: { equals: orderId } }, depth: 0 })).docs

test('livraison envoyée → « tout est bon » → reversement unique de la part vendeur', async ({ page, browser }) => {
  // The site's rate (20 %), whatever the integration tests left in the shared test base.
  await (await db()).updateGlobal({ slug: 'settings', data: { commissionRate: 20 } })
  const orderId = await buy(page, 'Veste en cuir marron')
  const seller = await sendAndWait6Hours(browser, 'Vendeuse Parakou-03', orderId)
  // As if a real provider had collected the money: test payments can't be ticked off.
  await (await db()).update({ collection: 'orders', id: orderId, data: { paymentReference: 'REEL-E2E' } })

  // 12 000 FCFA − 20 % de commission = 9 600 FCFA pour la vendeuse, en attente du retour.
  await seller.reload()
  await expect(seller.getByText(/En attente du\/de la client\(e\) : 9\s*600 FCFA/)).toBeVisible()

  await page.reload()
  const card = orderCard(page, 'Veste en cuir marron')
  await card.getByRole('button', { name: 'Oui, j’ai reçu mon colis, tout est bon.' }).click()
  await expect(card.getByText('Vente confirmée', { exact: true })).toBeVisible()

  const payouts = await payoutsOf(orderId)
  expect(payouts).toHaveLength(1)
  expect(payouts[0].amountFcfa).toBe(9600)

  // The team sees whom to pay and ticks it off once the money is sent.
  const admin = await login(browser, E2E_ADMIN_EMAIL, E2E_ADMIN_PASSWORD, '/admin')

  // The team has no cart: it follows the delivery instead.
  await expect(admin.getByRole('button', { name: /^Panier/ })).toHaveCount(0)
  await admin.goto('/panier')
  await expect(admin).toHaveURL(/\/admin\?section=commandes$/)
  const tracked = admin.getByTestId(`commande-${orderId}`)
  await expect(tracked.getByText(/^Remise au livreur le/)).toBeVisible()
  await expect(tracked.getByText('Réception confirmée par le/la client(e)')).toBeVisible()
  await expect(tracked.getByText(/Fidjrossè, Cotonou/)).toBeVisible()
  await expect(tracked.getByRole('link', { name: '+229 97 44 55 66' })).toBeVisible()

  await admin.getByRole('button', { name: /À payer/ }).click()
  const due = admin.getByRole('listitem').filter({ hasText: 'Vendeuse Parakou-03' })
  await expect(due.getByText('+229 97 00 00 00')).toBeVisible()
  await expect(due.getByText(/9\s*600 FCFA/)).toBeVisible()
  await due.getByLabel(/Référence du transfert/).fill('MTN-E2E')
  await due.getByRole('button', { name: 'Argent envoyé' }).click()
  await due.getByRole('button', { name: 'Annuler' }).click()
  expect((await payoutsOf(orderId))[0].paidAt).toBeFalsy()
  await due.getByRole('button', { name: 'Argent envoyé' }).click()
  await expect(due.getByText(/Tu as bien envoyé 9\s*600 FCFA à Vendeuse Parakou-03/)).toBeVisible()
  await due.getByRole('button', { name: 'Oui, c’est envoyé' }).click()
  await expect(due).toHaveCount(0)
  expect((await payoutsOf(orderId))[0]).toMatchObject({ reference: 'MTN-E2E' })

  await seller.reload()
  await expect(seller.getByText(/En attente du\/de la client\(e\) : 0 FCFA/)).toBeVisible()
  await expect(seller.getByText('Vente confirmée', { exact: true })).toBeVisible()
})

test('colis non reçu → reversement suspendu → l’admin rembourse le/la client(e)', async ({ page, browser }) => {
  const orderId = await buy(page, 'Robe longue noire')
  await sendAndWait6Hours(browser, 'Vendeur Cotonou-08', orderId)

  await page.reload()
  const card = orderCard(page, 'Robe longue noire')
  await card.getByRole('button', { name: 'Non, je n’ai pas reçu mon colis.' }).click()
  await expect(card.getByText('Suspendu (non-réception)')).toBeVisible()

  const admin = await login(browser, E2E_ADMIN_EMAIL, E2E_ADMIN_PASSWORD, '/admin')
  await admin.getByRole('button', { name: /Réclamations & alertes/ }).click()
  await admin.getByRole('button', { name: 'Rembourser le/la client(e)' }).click()
  await expect(admin.getByText('Réclamation clôturée : client(e) remboursé(e).')).toBeVisible()

  const order = await (await db()).findByID({ collection: 'orders', id: orderId, depth: 0 })
  expect(order.status).toBe('Annulée')
  expect(order.paymentStatus).toBe('remboursé')
  expect(await payoutsOf(orderId)).toHaveLength(0)

  await page.reload()
  await expect(orderCard(page, 'Robe longue noire').getByText('Statut : Annulée')).toBeVisible()
})
