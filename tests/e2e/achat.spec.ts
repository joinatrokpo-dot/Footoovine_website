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

  await expect(page).toHaveURL(/\/(bienvenue)?$/)

  // 2. Accès au catalogue (la page d'accueil redirige vers l'intro à la première visite)
  await page.goto('/catalogue')

  // 3. Ouvrir les filtres → choisir « Neuf » → « Appliquer »
  await page.getByRole('button', { name: 'Filtres' }).click()
  await page.getByRole('button', { name: 'Neuf', exact: true }).click()
  await page.getByRole('button', { name: 'Appliquer' }).click()

  await expect(page).toHaveURL(/etat=Neuf/)
  await expect(page.getByText('Gilet en maille bordeaux')).toBeVisible()

  // 4. Ouvrir la fiche article
  await page.getByRole('link', { name: 'Gilet en maille bordeaux' }).first().click()
  await expect(page).toHaveURL(/\/article\/\d+/)
  await expect(page.getByRole('heading', { name: 'Gilet en maille bordeaux' })).toBeVisible()

  // 5. « Acheter » ajoute l'article et ouvre le panier
  await page.getByRole('button', { name: 'Acheter' }).click()
  await expect(page).toHaveURL(/\/panier/)

  // 6. Vérifier le récapitulatif (5 500 + 1 000 = 6 500 FCFA) et renseigner la livraison
  await expect(page.getByText(/5\s*500 FCFA/).first()).toBeVisible()
  await expect(page.getByText(/1\s*000 FCFA/).first()).toBeVisible()
  await expect(page.getByText(/6\s*500 FCFA/).first()).toBeVisible()

  await page.getByLabel('Nom et prénom').fill('Awa Dossou')
  await page.getByLabel('Téléphone').fill('+229 97 11 22 33')
  await page.getByLabel('Adresse ou lieu de livraison').fill('Quartier Haie Vive, Cotonou')
  await page.getByLabel(/Précisions/).fill('Appeler 15 min avant')

  // 7. Validation et paiement simulé
  await page.getByRole('button', { name: 'Commander' }).click()

  // 8. Redirection vers « Mes commandes » avec la commande visible
  await expect(page).toHaveURL(/\/compte\/acheteur/)
  await expect(page.getByRole('heading', { name: 'Mes achats et livraisons' })).toBeVisible()
  await expect(page.getByText('Gilet en maille bordeaux')).toBeVisible()
  await expect(page.getByText('En attente du retour').first()).toBeVisible()
})
