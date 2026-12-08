# Branchement du front sur le serveur (pour Gemini)

Toutes ces fonctions s'exécutent côté serveur et lisent l'utilisateur dans le cookie de session. Le front n'envoie jamais d'identifiant d'utilisateur.
Les types renvoyés sont ceux de `src/lib/prototype-data.ts`. Un seul changement : `CategoryName` devient `string`, parce que l'équipe peut modifier les catégories.

## Lectures (à appeler depuis des Server Components)

| Import | Fonction | Renvoie |
|---|---|---|
| `@/lib/data/catalog` | `getCatalogArticles({ query, category, condition: 'Tout'\|'Neuf'\|'Seconde main', size, minPrice, maxPrice, sort: 'prix_asc'\|'prix_desc'\|'recents' })` | `CatalogArticle[]` |
| | `getArticle(id)` | `CatalogArticle \| null` (null si non publié ou vendu). `photos: string[]` donne toutes les photos dans l'ordre (`image` = la première) |
| | `getCategories()` | `{ id, name, hasSize }[]` (`id` à repasser à `upsertCategory` pour modifier une catégorie) |
| `@/lib/data/seller` | `getMySubmissions()`, `getMySales()`, `getMyEarnings()` | `SellerSubmission[]`, `OrderRecord[]`, `{ pendingFcfa, paidFcfa, payouts: { amountFcfa, date }[] }` |
| `@/lib/data/buyer` | `getMyOrders()`, `getMyClaims()` | `OrderRecord[]`, `MyClaim[]` |
| `@/lib/data/notifications` | `getNotifications()` | cloche : `{ id, message, link?, createdAt, read }[]` |
| `@/lib/data/admin` | `getPendingSubmissions()`, `getAdminOrders('toutes'\|'a_remettre'\|'en_livraison'\|'suspendues')`, `getOpenClaims()`, `getSellerReports()`, `getAdminFinance()`, `getCategories()`, `getSettings()` | réservé à l'équipe (404 sinon) |
| `@/lib/payload` | `getCurrentUser()` ; `requireAdmin(permission?)` | à appeler en tête de `src/app/(frontend)/admin/page.tsx` : visiteur non connecté redirigé vers `/connexion`, simple membre → 404 |

## Actions (Server Actions, `{ ok: true } | { ok: false, error }`, message `error` en français et prêt à afficher)

- `@/lib/actions/auth` : `register({ firstName, lastName, email, phone, password })` (connecte ensuite), `login({ email, password })`, `logout()`, `updatePayoutDetails({ mobileMoneyNumber, currentPassword })`, `requestPasswordReset({ email })` (répond toujours `ok`, même pour un e-mail inconnu), `resetPassword({ token, password })` (connecte ensuite).
- `@/lib/actions/checkout` : `placeOrder({ articleIds, delivery: { fullName, phone, address, notes? } })`.
- `@/lib/actions/seller` : `submitArticle(formData)`, `submitFinalListing(id, formData)`. Champs : `title`, `category` (nom), `priceFcfa`, `condition`, `size`, `description`, `photos` (fichiers, 8 maximum, 10 Mo chacun).
- `@/lib/actions/delivery` : `markDeliverySent(orderId)` (bouton « Livraison envoyée » du vendeur).
- `@/lib/actions/buyerReturn` : `respondToDelivery(orderId, 'ok'|'issue'|'not_received')` (`issue` renvoie `next: 'claim_form'`), `submitClaim({ orderId, motif, description, photoIds })`.
- `@/lib/actions/reportSeller` : `reportSeller({ articleId, reason, details? })`.
- `@/lib/actions/notifications` : `markNotificationRead(id)`.
- `@/lib/actions/admin` : `reviewSubmission(id, 'accepter'|'refuser'|'complement'|'publier', feedback?)`, `resolveClaim(id, 'reversement'|'remboursement', note?)`, `cancelUnavailableOrder(orderId)`, `upsertCategory({ id?, name, hasSize })`, `updateSettings({ commissionRate?, deliveryFeeFcfa? })`, `markReportHandled(id)`.

Après une action réussie, appeler `router.refresh()` (ou `refresh()` dans la page) pour relire les données.

## Photos privées (8 décembre) — à faire côté front

Une photo n'est visible par tous que si elle illustre un article **publié**. Les photos d'un article en attente, accepté ou refusé, et les preuves de réclamation, ne sont lisibles que par leur auteur et l'équipe concernée.
L'optimiseur de `next/image` télécharge l'image côté serveur **sans les cookies** : il reçoit un 403 pour ces photos privées. Ajouter `unoptimized` à ces `<Image>`, pour que le navigateur les charge avec sa session :

- `AdminSpace.tsx` : miniature des articles à valider (`sub.image`) et preuves de réclamation (`c.photos`) ;
- `SellerSpace.tsx` : miniatures de « Mes articles et leur statut » (`item.image`).

Les photos du catalogue, des fiches article et des commandes restent optimisées : elles sont publiques.

## Mot de passe oublié (8 décembre) — écrans à faire côté front

- Lien « Mot de passe oublié ? » sous le formulaire de `/connexion`, vers `/mot-de-passe-oublie`.
- `/mot-de-passe-oublie` : champ e-mail → `requestPasswordReset({ email })` → toujours afficher « Si un compte existe pour cette adresse, un e-mail vient d'être envoyé (lien valable 1 heure). »
- `/mot-de-passe/nouveau?token=…` (page ouverte depuis l'e-mail ; ce chemin est fixé côté serveur dans `src/lib/email/resetPassword.ts`) : nouveau mot de passe (8 caractères minimum) → `resetPassword({ token, password })` → en cas de succès, l'utilisateur est connecté : rediriger vers `/compte/acheteur`.
