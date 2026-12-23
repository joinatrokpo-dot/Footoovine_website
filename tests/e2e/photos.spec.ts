import { expect, test } from '@playwright/test'

test.use({ viewport: { width: 390, height: 780 } })

test('photo en plein écran : zoom, puis fermeture', async ({ page }) => {
  await page.goto('/catalogue')
  // Any article: other tests may have sold some.
  await page.locator('a[href^="/article/"]').first().click()
  await page.getByRole('button', { name: 'Agrandir la photo' }).click()
  const viewer = page.getByRole('dialog', { name: /^Photos de / })
  await expect(viewer).toBeVisible()

  await viewer.getByRole('button', { name: 'Zoomer' }).click()
  await expect(viewer.getByRole('button', { name: 'Dézoomer' })).toHaveAttribute('aria-pressed', 'true')
  await viewer.locator('[data-photo="0"]').dblclick()
  await expect(viewer.getByRole('button', { name: 'Zoomer' })).toBeVisible()

  await page.keyboard.press('Escape')
  await expect(viewer).toBeHidden()
  await expect(page.getByRole('button', { name: 'Agrandir la photo' })).toBeVisible()
})
