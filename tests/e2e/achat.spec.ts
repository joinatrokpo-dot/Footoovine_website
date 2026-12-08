import { expect, test } from '@playwright/test'

test('parcours d’achat complet : inscription → filtre Neuf → fiche → panier → paiement → suivi', async ({
  page,
}) => {
  // 1. Inscription d'une nouvelle acheteuse
  await page.goto('/inscription')
  await page.getByLabel('Prénom').fill('Awa')
  await page.getByLabel('Nom', { exact: true }).fill('Dossou')
  await page.getByLabel('Adresse e-mail').fill(`awa.e2e.${Date.now()}@test.bj`)
  await page.getByLabel('Téléphone').fill('+229 97 11 22 33')
  await page.getByLabel(/Mot de passe/).fill('MotDePasse123!')
  await page.getByRole('button', { name: 'Créer mon compte' }).click()

  await expect(page).toHaveURL(/\/$/)

  // 2. Accès au catalogue depuis la page de bienvenue
  await page.getByRole('link', { name: /Voir le catalogue/ }).click()
  await expect(page).toHaveURL(/\/catalogue/)

  // 3. Ouvrir les filtres → choisir « Neuf » → « Appliquer »
  await page.getByRole('button', { name: 'Filtres' }).click()
  await page.getByRole('button', { name: 'Neuf', exact: true }).click()
  await page.getByRole('button', { name: 'Appliquer' }).click()

  await expect(page).toHaveURL(/etat=Neuf/)
  await expect(page.getByText('Brume parfumée florale 100 ml')).toBeVisible()

  // 4. Ouvrir la fiche article
  await page.getByRole('link', { name: 'Brume parfumée florale 100 ml' }).first().click()
  await expect(page).toHaveURL(/\/article\/\d+/)
  await expect(page.getByRole('heading', { name: 'Brume parfumée florale 100 ml' })).toBeVisible()

  // 5. Ajouter au panier → tiroir ouvert
  await page.getByRole('button', { name: 'Ajouter au panier' }).click()
  const drawer = page.getByRole('dialog', { name: 'Panier et livraison' })
  await expect(drawer).toBeVisible()

  // 6. Vérifier le récapitulatif (4 000 + 1 000 = 5 000 FCFA) et renseigner la livraison
  await expect(drawer.getByText(/4\s*000 FCFA/).first()).toBeVisible()
  await expect(drawer.getByText(/1\s*000 FCFA/).first()).toBeVisible()
  await expect(drawer.getByText(/5\s*000 FCFA/).first()).toBeVisible()

  await drawer.getByLabel('Nom et prénom').fill('Awa Dossou')
  await drawer.getByLabel('Téléphone').fill('+229 97 11 22 33')
  await drawer.getByLabel('Adresse ou lieu de livraison').fill('Quartier Haie Vive, Cotonou')
  await drawer.getByLabel(/Précisions utiles/).fill('Appeler 15 min avant')

  // 7. Validation et paiement simulé
  await drawer.getByRole('button', { name: 'Valider et payer en ligne' }).click()

  // 8. Redirection vers « Mes commandes » avec la commande visible
  await expect(page).toHaveURL(/\/compte\/acheteur/)
  await expect(page.getByRole('heading', { name: 'Mes achats et livraisons' })).toBeVisible()
  await expect(page.getByText('Brume parfumée florale 100 ml')).toBeVisible()
  await expect(page.getByText('En attente du retour').first()).toBeVisible()
})
