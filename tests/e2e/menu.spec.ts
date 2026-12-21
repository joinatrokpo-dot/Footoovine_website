import { expect, test } from '@playwright/test'

test.use({ viewport: { width: 390, height: 780 } })

test('menu mobile : recherche, puis fermeture au retour en arrière', async ({ page }) => {
  await page.goto('/contact')
  const menu = page.getByRole('dialog', { name: 'Menu' })
  const open = () => page.getByRole('button', { name: 'Ouvrir le menu' }).click()

  await open()
  await menu.getByRole('searchbox').fill('robe')
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/catalogue\?q=robe/)
  await expect(menu).toBeHidden()

  // Same page, only the search changes: the menu must close on "back" here too.
  await open()
  await menu.getByRole('searchbox').fill('jean')
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/q=jean/)
  await open()
  await page.goBack()
  await expect(page).toHaveURL(/q=robe/)
  await expect(menu).toBeHidden()

  await open()
  await page.goBack()
  await expect(page).toHaveURL(/\/contact/)
  await expect(menu).toBeHidden()
})

test('menu ☰ aussi sur ordinateur', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto('/contact')
  await page.getByRole('button', { name: 'Ouvrir le menu' }).click()
  const menu = page.getByRole('dialog', { name: 'Menu' })
  await expect(menu.getByRole('link', { name: 'Notre histoire' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(menu).toBeHidden()
})

test('pépites du mois : à chaque ouverture du site, et depuis le menu', async ({ page, context }) => {
  await page.goto('/')
  await expect(page).toHaveURL(/\/bienvenue$/)
  await page.getByRole('link', { name: 'Passer' }).click()
  await expect(page).toHaveURL(/\/$/)
  // Same visit: the home page stays put.
  await page.goto('/')
  await expect(page).toHaveURL(/\/$/)
  await page.getByRole('button', { name: 'Ouvrir le menu' }).click()
  await page.getByRole('dialog', { name: 'Menu' }).getByRole('link', { name: 'Pépites du mois' }).click()
  await expect(page).toHaveURL(/\/bienvenue$/)
  // A new opening of the site (new tab) shows them again.
  const other = await context.newPage()
  await other.goto('/')
  await expect(other).toHaveURL(/\/bienvenue$/)
})
