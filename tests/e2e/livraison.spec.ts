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
  await page.getByLabel('Mot de passe').fill(password)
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
  await page.getByLabel(/Mot de passe/).fill('MotDePasse123!')
  await page.getByRole('button', { name: 'Créer mon compte' }).click()
  await expect(page).toHaveURL(/\/$/)

  await page.goto('/catalogue')
  await page.getByRole('link', { name: title }).first().click()
  await page.getByRole('button', { name: 'Ajouter au panier' }).click()
  const drawer = page.getByRole('dialog', { name: 'Panier et livraison' })
  await drawer.getByLabel('Nom et prénom').fill('Koffi Agossou')
  await drawer.getByLabel('Téléphone').fill('+229 97 44 55 66')
  await drawer.getByLabel('Adresse ou lieu de livraison').fill('Fidjrossè, Cotonou')
  await drawer.getByRole('button', { name: 'Valider et payer en ligne' }).click()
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
  await expect(seller.getByText('Colis remis au coursier')).toBeVisible()

  const p = await db()
  await p.db.drizzle.execute(
    sql`UPDATE orders SET delivery_sent_at = now() - interval '7 hours' WHERE id = ${orderId}`,
  )
  return seller
}

const payoutsOf = async (orderId: number) =>
  (await (await db()).find({ collection: 'payouts', where: { order: { equals: orderId } }, depth: 0 })).docs

test('livraison envoyée → « tout est bon » → reversement unique de la part vendeur', async ({ page, browser }) => {
  const orderId = await buy(page, 'Jean droit taille haute')
  const seller = await sendAndWait6Hours(browser, 'Vendeuse Parakou-03', orderId)

  // 5 500 FCFA − 30 % de commission = 3 850 FCFA pour la vendeuse, en attente du retour.
  await seller.reload()
  await expect(seller.getByText(/En attente de retour acheteur : 3\s*850 FCFA/)).toBeVisible()

  await page.reload()
  const card = orderCard(page, 'Jean droit taille haute')
  await card.getByRole('button', { name: 'Oui, j’ai reçu mon colis, tout est bon.' }).click()
  await expect(card.getByText('Reversement déclenché')).toBeVisible()

  const payouts = await payoutsOf(orderId)
  expect(payouts).toHaveLength(1)
  expect(payouts[0].amountFcfa).toBe(3850)

  await seller.reload()
  await expect(seller.getByText(/En attente de retour acheteur : 0 FCFA/)).toBeVisible()
  await expect(seller.getByText('Reversement déclenché')).toBeVisible()
})

test('colis non reçu → reversement suspendu → l’admin rembourse l’acheteur', async ({ page, browser }) => {
  const orderId = await buy(page, 'Baskets blanches épurées')
  await sendAndWait6Hours(browser, 'Vendeur Cotonou-08', orderId)

  await page.reload()
  const card = orderCard(page, 'Baskets blanches épurées')
  await card.getByRole('button', { name: 'Non, je n’ai pas reçu mon colis.' }).click()
  await expect(card.getByText('Suspendu (non-réception)')).toBeVisible()

  const admin = await login(browser, E2E_ADMIN_EMAIL, E2E_ADMIN_PASSWORD, '/admin')
  await admin.getByRole('button', { name: /Réclamations & alertes/ }).click()
  await admin.getByRole('button', { name: 'Rembourser l’acheteur' }).click()
  await expect(admin.getByText('Réclamation clôturée : acheteur remboursé.')).toBeVisible()

  const order = await (await db()).findByID({ collection: 'orders', id: orderId, depth: 0 })
  expect(order.status).toBe('Annulée')
  expect(order.paymentStatus).toBe('remboursé')
  expect(await payoutsOf(orderId)).toHaveLength(0)

  await page.reload()
  await expect(orderCard(page, 'Baskets blanches épurées').getByText('Statut : Annulée')).toBeVisible()
})
