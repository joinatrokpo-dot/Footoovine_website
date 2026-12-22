import { expect, test, type Page } from '@playwright/test'

import { E2E_DEMO_PASSWORD } from './globalSetup'

// Hearts and cart belong to the account, never to the browser.

const ARTICLE = 'Duo de vases peints à la main' // Neuf, and no other test buys it

async function fillLogin(page: Page, email: string) {
  await page.getByLabel('Adresse e-mail').fill(email)
  await page.getByLabel('Mot de passe', { exact: true }).fill(E2E_DEMO_PASSWORD)
  await page.getByRole('button', { name: 'Se connecter' }).click()
}

async function register(page: Page, email: string) {
  await page.goto('/inscription')
  await page.getByLabel('Prénom').fill('Awa')
  await page.getByLabel('Nom', { exact: true }).fill('Dossou')
  await page.getByLabel('Adresse e-mail').fill(email)
  await page.getByLabel('Téléphone').fill('+229 97 11 22 33')
  await page.getByLabel(/^Mot de passe \(/).fill(E2E_DEMO_PASSWORD)
  await page.getByLabel('Confirme le mot de passe').fill(E2E_DEMO_PASSWORD)
  await page.getByRole('button', { name: 'Créer mon compte' }).click()
  await expect(page).toHaveURL(/\/(bienvenue)?$/)
}

const heart = (page: Page) => page.getByRole('button', { name: 'Ajouter aux coups de cœur' }).first()
const filledHeart = (page: Page) => page.getByRole('button', { name: 'Retirer des coups de cœur' })

test('coups de cœur et panier sont liés au compte', async ({ page, browser }) => {
  const email = `coeur.e2e.${Date.now()}@test.bj`
  await register(page, email)

  // Signed in: the heart is stored on the account, the article goes to the cart.
  await page.goto('/catalogue')
  await page.getByRole('link', { name: ARTICLE }).first().click()
  await expect(page).toHaveURL(/\/article\/\d+/)
  const saved = page.waitForResponse((r) => r.request().method() === 'POST')
  await heart(page).click()
  await saved
  await expect(filledHeart(page)).toBeVisible()
  await page.getByRole('button', { name: 'Acheter' }).click()
  await expect(page).toHaveURL(/\/panier/)
  await expect(page.getByText(ARTICLE, { exact: true })).toBeVisible()
  await page.goto('/favoris')
  await expect(page.getByText(ARTICLE, { exact: true })).toBeVisible()

  // Signed out on the same browser: no heart left, and both pages ask to sign in.
  await page.getByRole('button', { name: 'Se déconnecter' }).click()
  await expect(page).toHaveURL(/\/(bienvenue)?$/)
  await page.goto('/favoris')
  await expect(page).toHaveURL(/\/connexion\?next=/)
  await page.goto('/catalogue')
  await expect(heart(page)).toBeVisible()
  await expect(filledHeart(page)).toHaveCount(0)

  // Someone else on the same phone sees neither the cart nor the hearts.
  await register(page, `autre.e2e.${Date.now()}@test.bj`)
  await page.goto('/panier')
  await expect(page.getByText('Ton panier est vide.')).toBeVisible()
  await page.goto('/favoris')
  await expect(page.getByText('Aucun article')).toBeVisible()

  // Another device: a heart touched while signed out leads to the login page and back, with the account's hearts.
  const other = await (await browser.newContext()).newPage()
  await other.goto('/catalogue?etat=Neuf')
  await heart(other).click()
  await expect(other).toHaveURL(/\/connexion\?next=/)
  await fillLogin(other, email)
  await expect(other).toHaveURL(/\/catalogue\?etat=Neuf/)
  await expect(filledHeart(other)).toHaveCount(1)

  // Removing it is saved too.
  const removed = other.waitForResponse((r) => r.request().method() === 'POST')
  await filledHeart(other).click()
  await removed
  await other.goto('/favoris')
  await expect(other.getByText('Aucun article')).toBeVisible()
})
