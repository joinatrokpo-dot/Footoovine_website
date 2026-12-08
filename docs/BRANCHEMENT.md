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
| `@/lib/data/favorites` | `getMyFavorites()`, `getMyFavoriteIds()` | coups de cœur encore en vente (`CatalogArticle[]`) ; ids des articles pour remplir les cœurs. Vide si personne n'est connecté |
| `@/lib/data/notifications` | `getNotifications()` | cloche : `{ id, message, link?, createdAt, read }[]` |
| `@/lib/data/admin` | `getPendingSubmissions()`, `getAdminOrders('toutes'\|'a_remettre'\|'en_livraison'\|'suspendues')`, `getOpenClaims()`, `getSellerReports()`, `getAdminFinance()`, `getCategories()`, `getSettings()` | réservé à l'équipe (404 sinon) |
| `@/lib/payload` | `getCurrentUser()` ; `requireAdmin(permission?)` | à appeler en tête de `src/app/(frontend)/admin/page.tsx` : visiteur non connecté redirigé vers `/connexion`, simple membre → 404 |

## Actions (Server Actions, `{ ok: true } | { ok: false, error }`, message `error` en français et prêt à afficher)

- `@/lib/actions/auth` : `register({ firstName, lastName, email, phone, password, turnstileToken })` (connecte ensuite), `login({ email, password })`, `logout()`, `updatePayoutDetails({ mobileMoneyNumber, currentPassword })`, `requestPasswordReset({ email })` (répond toujours `ok`, même pour un e-mail inconnu), `resetPassword({ token, password })` (connecte ensuite).
- `@/lib/actions/checkout` : `placeOrder({ articleIds, delivery: { fullName, phone, address, notes? } })`.
- `@/lib/actions/seller` : `submitArticle(formData)`, `submitFinalListing(id, formData)`. Champs : `title`, `category` (nom), `priceFcfa`, `condition`, `size`, `description`, `photos` (fichiers, 8 maximum, 10 Mo chacun).
- `@/lib/actions/delivery` : `markDeliverySent(orderId)` (bouton « Livraison envoyée » du vendeur).
- `@/lib/actions/buyerReturn` : `respondToDelivery(orderId, 'ok'|'issue'|'not_received')` (`issue` renvoie `next: 'claim_form'`), `submitClaim({ orderId, motif, description, photoIds, turnstileToken })`.
- `@/lib/actions/reportSeller` : `reportSeller({ articleId, reason, details? })`.
- `@/lib/actions/favorites` : `toggleFavorite(articleId)` → `{ ok: true, favorite }` (ajouté ou retiré) ; non connecté → `{ ok: false, needsLogin: true, error }` : renvoyer vers `/connexion?next=<page actuelle>`.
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

## Anti-robot Turnstile (8 décembre) — à faire côté front

`register` et `submitClaim` vérifient maintenant un jeton Cloudflare Turnstile (`turnstileToken`). Sans jeton valide, ils renvoient `{ ok: false, error: 'La vérification anti-robot a échoué…' }`.

- Lire la clé publique **côté serveur** (`process.env.TURNSTILE_SITE_KEY`) dans la page `/inscription` et dans la page qui affiche le formulaire de réclamation, puis la passer en prop au composant client. Clé vide : n'afficher aucun widget (c'est le cas en e2e et en CI ; le serveur ne vérifie alors rien).
- Widget : script `https://challenges.cloudflare.com/turnstile/v0/api.js` (avec `async defer`), puis `<div class="cf-turnstile" data-sitekey={siteKey} data-language="fr" data-theme="light" data-size="flexible">`. Au submit, lire le champ caché `cf-turnstile-response` du formulaire et l'envoyer comme `turnstileToken`.
- Après un refus (`ok: false`), réinitialiser le widget (`window.turnstile?.reset()`) : un jeton ne sert qu'une fois.
- En développement, les clés de test Cloudflare mises par `tools/` valident toujours : rien à créer.

## Liste de travail de Gemini (8 décembre)

1. **Committer le travail en cours** (pages `/comment-ca-marche`, `/politique-de-vente`, `/compte/vendeur/proposer`, `/compte/vendeur/politique-de-vente` et les composants modifiés) : il bloque l'ouverture de la PR vers `main`. Vérifier avant : `pnpm lint`, `pnpm exec tsc --noEmit`, `pnpm build`, `pnpm test:e2e`.
2. **Photos privées** : `unoptimized` sur les trois `<Image>` listées plus haut (encore à faire).
3. **Mot de passe oublié** : les deux écrans et le lien sur `/connexion` (encore à faire).
4. **Turnstile** : le widget sur l'inscription et la réclamation (section ci-dessus).
5. **Refonte du design** d'après le canvas validé « Template Footoovine » (https://claude.ai/artifact/V62oKnhbkb3aED3aR1F9Fb ; sources dans `design/template/*.dc.html`) :
   - fond `#F1EFF6` (gris-100), cartes blanches avec l'ombre teintée `0 14px 30px -12px rgba(46,16,101,.22)`, boutons ronds blancs en relief, capsules creusées (`inset 0 2px 6px rgba(46,16,101,.12)`) pour les choix ;
   - violet-900 pour la coque (barre de navigation flottante, bannière coup de cœur, total du panier, option choisie), violet-500 seulement pour le bouton principal, les prix et l'onglet actif, rose en petites touches (pastille, cercles, une tuile sur deux sur fond rose-50) ;
   - écran d'intro « Coup de cœur du mois » (3 écrans, photos en arches) avant l'accueil ;
   - fiche article : photo en arche sur fond lilas, 4 vignettes rondes (fondu flou de 240 ms au changement), feuille blanche avec titre, prix, capsule taille / état, bloc vendeuse et « Ajouter au panier » + bouton panier rond violet-900 ;
   - tuiles produit : titre et prix en haut, photo en bas à droite, flèche ronde en bas à gauche ;
   - animations : ease-out `cubic-bezier(0.23,1,0.32,1)`, `scale(0.97)` à l'appui, tout coupé sous `prefers-reduced-motion`.
   Ni avis, ni stories : le cahier des charges ne les prévoit pas.
6. **Coups de cœur** (décision de la propriétaire, 8 décembre) : bouton cœur sur les tuiles du catalogue et sur la fiche article.
   - Cœur plein `rose-500` quand l'article est un coup de cœur, contour sinon ; `aria-pressed` et `aria-label` « Ajouter aux coups de cœur » / « Retirer des coups de cœur ».
   - Les états viennent de `getMyFavoriteIds()` ; au clic, `toggleFavorite(id)`. Si `needsLogin`, aller sur `/connexion?next=…` (un visiteur non connecté voit le cœur mais ne peut pas l'utiliser).
   - Une page « Mes coups de cœur » dans le compte (`getMyFavorites()`), avec un état vide : « Touche le cœur d'un article pour le retrouver ici. »
