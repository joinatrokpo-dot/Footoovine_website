# Modules confiés à Gemini (8 décembre 2026)

Gemini, tu prends en charge **le front de chaque module** de `docs/ARCHITECTURE.md` (lot 2). Le serveur est terminé et testé : tu n'as plus qu'à brancher les écrans dessus.

## ⭐ Travail en cours — du 10 au 14 décembre 2026 (Claude revient dimanche)

Claude a terminé le serveur des tâches ci-dessous : tout est sur la branche `feat/payload-setup` (commit `a16dea0`) et testé.
**Ne travaille que sur cette branche.** Fais les tâches dans l'ordre : 1 à 3 débloquent la mise en ligne de la pièce d'identité ; 6 à 10 sont des améliorations indépendantes.

### Règles de sécurité (en plus des règles communes plus bas)

- **Demande toujours avant** une suppression de fichier (`rm`, `git rm`…), une grosse modification (refonte d'un fichier entier, plus de ~150 lignes changées) ou toute commande hors de ce dépôt.
- **Interdit** : `git push`, `git reset --hard`, `git checkout -- …`, `git clean`, `git stash`, `sudo`, `pnpm add` / `npm install` (aucune nouvelle dépendance), toucher à `.env*`.
- **Autorisé** : un `git commit` local par tâche terminée, message en anglais du type `feat: seller identity upload screen`. Claude relit et déploie.
- Avant chaque commit : `pnpm lint`, `pnpm typecheck` et `pnpm build` passent. Les écrans touchés sont testés à la main sur `pnpm dev`, en largeur téléphone (390 px) puis ordinateur.
- Tes fichiers restent `src/components/**`, `src/app/(frontend)/**`, `src/context/**`, `public/**`. Si une fonction serveur manque, **n'écris pas de code serveur** : note le besoin dans la section « Questions pour Claude » tout en bas de ce bloc.

### Tâche 1 — Pièce d'identité de la vendeuse (espace vendeuse)

Règle métier : une vendeuse peut proposer des articles tout de suite, mais **aucun ne sera publié tant que sa pièce d'identité n'est pas vérifiée** par l'équipe.

- Le statut est dans l'utilisateur de la session : `user.identityStatus` vaut `'à fournir' | 'à vérifier' | 'vérifiée' | 'refusée'` (lis-le côté serveur dans la page, avec `getCurrentUser()` de `@/lib/payload`, et passe-le en prop).
- Envoi : Server Action `submitIdentity(formData)` de `@/lib/actions/identity`, avec la photo dans le champ **`document`**. Réduis la photo avant l'envoi avec `shrinkPhoto` (`src/components/sections/seller/photoValidation.ts`), comme pour les articles. Réponse `{ ok: true } | { ok: false, error }`.
- Dans `/compte/vendeur` (en haut) et sur `/compte/vendeur/proposer`, un bandeau selon le statut :
  - `à fournir` : « Pour que tes articles soient publiés, envoie une photo de ta pièce d'identité (CNI, passeport ou permis). Elle reste privée : seule l'équipe Footoovine la voit. » + bouton « Envoyer ma pièce d'identité » ;
  - `à vérifier` : « Ta pièce d'identité est en cours de vérification. Tes articles pourront être publiés dès qu'elle est validée. » (pas de bouton) ;
  - `refusée` : « Ta pièce d'identité n'a pas pu être validée. Envoie une nouvelle photo, nette et lisible. » + bouton ;
  - `vérifiée` : rien, ou une petite pastille « Identité vérifiée ».
- Champ fichier avec `accept="image/*"` et `capture="environment"` (appareil photo du téléphone), un aperçu, et le rappel « Photo nette, les 4 coins visibles, sans reflet ».
- Après succès : toast « Pièce d'identité envoyée. » puis `router.refresh()`.

### Tâche 2 — Photo d'annonce facultative (2ᵉ étape de l'article)

- À l'étape « annonce finale » (`SellerSpace.tsx`, l'appel à `submitFinalListing(id, formData)`) :
  - les photos du champ `photos` **s'ajoutent** désormais aux vraies photos déjà vérifiées (8 au total au maximum). Change le texte : « Ajouter des photos (elles s'ajoutent à celles déjà envoyées) » ;
  - ajoute un champ **`listingPhoto`** (une seule image, facultative) : « Photo d'annonce (facultative) — une jolie photo mise en avant en premier dans le catalogue. Sans elle, ce sont tes vraies photos qui sont affichées. »
- Le catalogue et la fiche article l'affichent déjà en premier (rien à faire côté affichage).

### Tâche 3 — Tableau de bord des admins (`/admin`, onglet « Vue d'ensemble » en premier)

Chaque bloc n'apparaît que si l'admin a la permission indiquée (la page reçoit déjà `permissions`).

| Bloc | Permission | Données (`@/lib/data/admin`, à charger dans `src/app/(frontend)/admin/page.tsx`) |
|---|---|---|
| Articles à valider (nombre + lien vers l'onglet) | `articles` | `getPendingSubmissionsAs` (déjà chargé) |
| **Pièces d'identité à vérifier** | `articles` | **`getPendingIdentitiesAs(payload, user)`** → `{ userId, label, email, documentUrl, sentAt }[]` |
| Commandes à suivre | `commandes` | `getAdminOrdersAs` (déjà chargé) |
| Réclamations ouvertes, signalements | `reclamations`, `articles` | déjà chargés |
| Argent : ventes, commission, à reverser, déjà reversé, remboursements | `reversements` | `getAdminFinanceAs` (déjà chargé) : `salesFcfa`, `commissionsFcfa`, `toPayFcfa`, `paidFcfa`, `refundsFcfa` |

- Pièces d'identité : pour chacune, la photo (`<Image … unoptimized />` obligatoire, c'est une photo privée ; clic = ouverture en grand), le nom, la date d'envoi, et deux boutons **« Valider »** / **« Refuser »** → `reviewIdentity(userId, 'vérifiée' | 'refusée')` de `@/lib/actions/identity`, puis `router.refresh()`. Demande une confirmation avant « Refuser ».
- Les chiffres en grandes tuiles (style des cartes de `Design.md`), montants avec `formatFcfa`.

### Tâche 4 — Tableau de bord de l'admin principale (même page, seulement si `permissions` contient `comptes`)

- Données : `getOwnerTrendsAs(payload, user)` → 7 séries de 12 mois, chacune `{ month: '2026-12', value }[]`, du plus ancien au plus récent : `logins`, `signups`, `newSellers`, `publishedArticles`, `salesCount`, `salesFcfa`, `commissionsFcfa`.
- Affichage : une tuile « ce mois-ci » par série avec l'évolution par rapport au mois précédent (▲ +12 % / ▼ −5 %), et un graphique par série sur 12 mois (barres ou courbe). Mois en français court (« déc. 26 »).
- **Pas de bibliothèque de graphiques** (pas de nouvelle dépendance) : des barres en SVG ou en `div` suffisent. Accessibles : un `aria-label` résumé ou un tableau masqué avec les valeurs.
- Les connexions ne sont comptées que depuis le 10 décembre 2026 : sous ce graphique, « Comptées depuis le 10 décembre 2026 ».

### Tâche 5 — Refonte du header et du footer

- Direction : le canvas validé « Template Footoovine » (`design/template/*.dc.html`, voir aussi la section « Refonte du design » de `docs/BRANCHEMENT.md`) et `Design.md`.
- **Header** : logo, recherche, cloche (`NotificationBell`), panier avec pastille du nombre d'articles, compte. Sur téléphone : simple et léger, la navigation principale reste en bas (`MobileBottomNav`).
- **Footer** : slogan « Shop. Sell. Slay. », liens (Comment ça marche, Politique de vente, Notre histoire, Contact), réseaux (Instagram, Snapchat, WhatsApp, déjà dans `SiteFooter`), et une place prévue pour « Mentions légales · CGU · CGV · Confidentialité » (pages pas encore écrites : liens masqués pour l'instant).
- On dit « seconde vie », jamais « seconde main ».
- Fais des captures (téléphone et ordinateur) avant/après et note leur chemin ici : la propriétaire valide avant que Claude déploie.

### Tâche 6 — Message clair sur la page de connexion

- Quand `/connexion` est ouverte avec un `next` qui vient du panier, d'une fiche article ou des coups de cœur, affiche au-dessus du formulaire une phrase adaptée :
  - `next` commence par `/panier` ou `/article/` : « Connecte-toi pour ajouter cet article à ton panier et finaliser ton achat. » ;
  - `next` commence par `/favoris` : « Connecte-toi pour retrouver tes coups de cœur. » ;
  - sinon, rien de plus qu'aujourd'hui.
- Même phrase sur `/inscription` si on y arrive avec ce `next`, avec « Pas encore de compte ? Il ne faut qu'une minute. »

### Tâche 7 — Pages d'erreur à l'image de Footoovine

- `src/app/(frontend)/not-found.tsx` : page 404 douce (« Cet article a peut-être trouvé une seconde vie ailleurs… »), boutons « Voir le catalogue » et « Retour à l'accueil ».
- `src/app/(frontend)/error.tsx` (composant client, voir le guide Next dans `node_modules/next/dist/docs/`) : « Oups, quelque chose s'est mal passé. » + bouton « Réessayer » (`reset()`) + lien accueil. N'affiche jamais le message technique de l'erreur.
- Une fiche article introuvable (`/article/[id]`) doit montrer cette 404 (`notFound()`), pas une page vide.

### Tâche 8 — Partage WhatsApp / réseaux et titres des pages

- Chaque page a un `title` et une `description` en français (`metadata` ou `generateMetadata`), au format « Catalogue — Footoovine ».
- `/article/[id]` : `generateMetadata` avec le titre de l'article, son prix (`formatFcfa`) et **sa première photo en image Open Graph** (`openGraph.images`). Lis l'article avec la même fonction de `@/lib/data/catalog` que la page. Résultat attendu : un lien d'article collé dans WhatsApp affiche la photo, le titre et le prix.
- Ne mets aucune image Open Graph sur les pages du compte ou de l'admin (privées).

### Tâche 9 — Site installable sur le téléphone (préparation des notifications)

- Exception à tes dossiers : tu peux créer `src/app/manifest.ts` (voir le guide « manifest » de Next) et des icônes dans `public/icons/`.
- Manifeste : nom « Footoovine », nom court « Footoovine », `start_url: '/'`, `display: 'standalone'`, couleurs de `Design.md` (fond et thème), icônes 192 et 512 px (+ une version `maskable`), et une `apple-touch-icon` (180 px) déclarée dans les `metadata` du layout.
- Pars du logo existant (`public/brand/`, `src/app/(frontend)/icon.svg`). Si tu dois générer des PNG, demande avant d'installer quoi que ce soit.
- Ne crée **pas** de service worker : Claude s'en charge avec les notifications push.

### Tâche 10 — Passe téléphone et accessibilité sur toutes les pages

- Sur `pnpm dev`, en 390 px puis en ordinateur, parcours : accueil, catalogue (filtres, tri, recherche), fiche article, panier, connexion, inscription, mot de passe oublié, compte acheteur, compte vendeuse (proposer, articles, ventes), coups de cœur, comment ça marche, politique de vente, contact, notre histoire, admin.
- Corrige ce qui déborde, ce qui est trop petit à toucher (cibles d'au moins 44 px), les contrastes faibles, les champs sans label, les boutons sans nom accessible, l'ordre de tabulation et le focus invisible.
- Liste dans « Questions pour Claude » ce que tu n'as pas pu corriger seul.
- Le dossier vide `src/app/(frontend)/[locale]/` semble inutile : **demande à la propriétaire** avant de le supprimer.

### Nouvelles tâches (11 à 16) — à faire après la 10

Avant de commencer : les tâches 6 à 10 sont encore **non commitées** dans l'arbre de travail. Vérifie-les (`pnpm lint`, `pnpm typecheck`, `pnpm build`), puis fais **un commit par tâche** avant de passer à la 11. Mêmes règles de sécurité que plus haut.

### Tâche 11 — Boutons « en cours » et formulaires sans double envoi

- Sur **tous** les formulaires qui appellent une Server Action (connexion, inscription, mot de passe, proposer un article, annonce finale, pièce d'identité, panier / `placeOrder`, réclamation, signalement, Mobile Money, admin), le bouton d'envoi est **désactivé pendant l'envoi** et affiche un texte d'attente (« Envoi… », « Paiement… »). Utilise `useTransition` / `useActionState` / `useFormStatus` selon ce que le formulaire utilise déjà.
- Erreurs : le message renvoyé par l'action s'affiche près du bouton dans une zone `role="alert"` ; une erreur propre à un champ est reliée au champ (`aria-describedby`, `aria-invalid`).
- Test à la main : un double-clic rapide sur « Payer » ne doit créer qu'**une** commande.

### Tâche 12 — Écrans de chargement

- Ajoute des `loading.tsx` (voir le guide « loading » dans `node_modules/next/dist/docs/`) pour `/catalogue`, `/article/[id]`, `/compte/**`, `/favoris` et `/admin`.
- Des squelettes aux formes de la page (grille de cartes grises pour le catalogue, bloc photo + texte pour la fiche), couleurs de `Design.md`, animation douce désactivée avec `prefers-reduced-motion`.
- Pas de texte technique, pas de spinner plein écran.

### Tâche 13 — États vides soignés

Chaque liste vide affiche une phrase chaleureuse et **un bouton d'action**, jamais une zone blanche :

| Où | Texte | Bouton |
|---|---|---|
| Catalogue sans résultat | « Aucun article ne correspond… pour l'instant. » | « Effacer les filtres » (→ `/catalogue`) |
| Coups de cœur | « Tu n'as pas encore de coup de cœur. » | « Découvrir le catalogue » |
| Panier | « Ton panier est vide. » | « Découvrir le catalogue » |
| Mes commandes | « Tu n'as encore rien commandé. » | « Découvrir le catalogue » |
| Mes articles / Mes ventes | « Tu n'as encore rien proposé. Donne une seconde vie à tes pièces ! » | « Proposer un article » |
| Cloche | « Aucune notification pour l'instant. » | — |
| Admin (chaque onglet) | « Rien à traiter, tout est à jour. » | — |

### Tâche 14 — Catalogue : filtres visibles et faciles à retirer

- Au-dessus des résultats : le **nombre d'articles** (« 12 articles ») et les filtres actifs en **pastilles** (« Robes × », « Taille M × », « 5 000 – 20 000 FCFA × »). Un clic sur × retire ce seul filtre de l'URL. Un lien « Tout effacer » quand il y en a au moins un.
- Sur téléphone : le panneau de filtres s'ouvre dans un tiroir (bouton « Filtres (2) » avec le nombre de filtres actifs), fermable avec Échap et le bouton retour ; le focus revient sur le bouton à la fermeture.
- Tout reste piloté par l'URL (lien partageable) : aucun nouvel état côté serveur.

### Tâche 15 — Fiche article : partager et articles similaires

- Bouton **« Partager »** : `navigator.share({ title, url })` quand il existe (téléphone), sinon deux choix : « Envoyer sur WhatsApp » (`https://wa.me/?text=` + titre + lien, encodé) et « Copier le lien » (toast « Lien copié »).
- En bas de la fiche : **« Dans le même esprit »**, 4 articles de la même catégorie, sans l'article affiché, lus avec `getCatalogArticles({ category, sort: 'recents' })` dans la page (Server Component). Rien si aucun autre article.
- Réutilise la carte article du catalogue, ne crée pas une nouvelle carte.

### Tâche 16 — Petits retours visuels (micro-interactions)

- Ajout au panier : toast « Ajouté au panier » + la pastille du panier dans le header qui « pulse » une fois.
- Coup de cœur : le cœur se remplit avec un petit rebond ; `aria-pressed` reflète l'état.
- Survol / appui des cartes et boutons : léger, cohérent avec `Design.md` (pas de nouvelle bibliothèque d'animation, CSS uniquement).
- Tout est coupé avec `prefers-reduced-motion: reduce`.
- Captures avant / après comme pour la tâche 5, chemin noté dans « Questions pour Claude ».

### Nouvelles tâches (17 à 20) — 21 décembre 2026

Avant de commencer : fais un commit par tâche, comme pour les tâches 11 à 16.
**Ne touche pas** aux fichiers sur lesquels Claude travaille en ce moment (parcours vendeur et onglet « Contrats ») :
`src/components/sections/seller/**`, `src/app/(frontend)/compte/vendeur/**`, `src/app/(frontend)/admin/**`,
`src/components/sections/admin/**`. Si une tâche semble les demander, note-le dans « Questions pour Claude ».
Pas de nouveau frais de livraison nulle part : la livraison se négocie hors du site.

### Tâche 17 — Passe visuelle sur les derniers changements

- Header : le menu ☰ est maintenant aussi sur ordinateur, « Comment ça marche » n'est plus dans la barre du haut.
  Vérifie de 768 à 1440 px qu'il n'y a ni débordement ni chevauchement (recherche, prénom, cloche, cœur).
- Footer : logo, nouveau texte d'accroche (« La plateforme qui fait tourner ton dressing… ») et réseaux, sans liens.
  Vérifie mobile (au-dessus de la barre du bas) et ordinateur.
- `/notre-histoire` et `/bienvenue` : nouveaux textes Shop / Sell / Slay, vérifie la lecture sur petit écran (360 px).
- **Ne change aucun texte** : ce sont les mots de la propriétaire. Corrections visuelles uniquement, captures avant / après.

### Tâche 18 — Badge « Pépite du mois » sur les cartes

- L'équipe choisit jusqu'à 3 pépites dans `/admin`. Côté serveur : `getPepitesWith(payload)` (`src/lib/data/catalog.ts`)
  renvoie ces articles, dans l'ordre choisi.
- Dans les pages catalogue et accueil (Server Components), lis ces ids et passe-les à la carte : petit badge
  « Pépite du mois » sur `ArticleCard` (`src/components/sections/home/ArticleCard.tsx`). Rien si aucune pépite.
- Badge lisible (contraste AA), annoncé aux lecteurs d'écran, cohérent avec `Design.md`.

### Tâche 19 — Section « Pépites du mois » sur l'accueil

- En haut de l'accueil (`/`), sous le hero : les pépites choisies (même carte article), titre « Pépites du mois ».
- Section absente si aucune pépite. Si la base ne répond pas, la page s'affiche quand même sans la section
  (même principe que `/bienvenue/page.tsx` : `.catch` qui journalise et renvoie `[]`).
- Le lien « Pépites du mois » du menu ☰ pointe vers `/bienvenue` : ne le change pas.

### Tâche 20 — « Comment ça marche » : nouveau parcours vendeur

- Avant le premier article, le vendeur passe maintenant par 3 étapes : **ses informations** (prénom, nom, numéro,
  adresse), **sa pièce d'identité**, puis **l'engagement vendeur** signé sur le site (copie reçue par e-mail).
- Mets à jour la partie vendeur de `HowItWorksContent` (`src/components/sections/home/HowItWorksContent.tsx`)
  pour l'expliquer simplement, en tutoyant, sans parler de frais de livraison.
- Fais relire le texte à la propriétaire avant le commit (note-le dans « Questions pour Claude »).

### Nouvelles tâches (21 et 22) — 21 décembre 2026, après relecture

**Exception accordée par la propriétaire pour la tâche 21 seulement** : tu peux modifier, en plus de tes fichiers,
`src/migrations/20261221_120000_clothing_categories.ts`, `src/lib/data/catalog.ts`, `src/lib/prototype-data.ts`,
`seed/index.ts`, `seed/test-catalogue.ts`, `tests/int/categories.int.test.ts` et `tests/helpers/articles.ts`.
Toujours interdit : `src/lib/sellerAgreement.ts`, `src/lib/contractPdf.ts`, `src/collections/**`,
`src/components/sections/seller/**`, `src/app/(frontend)/compte/vendeur/**`, l'admin (contrat PDF, Claude y travaille).
Ne pousse rien : Claude relit et pousse.

### Tâche 21 — Nouvelles catégories de vêtements : rendre la migration sûre

Contexte : la migration `20261221_120000_clothing_categories.ts` (non poussée) renomme « Vêtements » en
« Autres vêtements » (même id, les articles restent attachés) et crée Robes, Pantalons, Jupes, Chemises, Hauts,
Ensembles, Vestes & manteaux (avec taille, ordre 1 à 7, « Autres vêtements » en 9). Elle est déjà appliquée sur la
base locale. Les migrations tournent **au démarrage en production** : si l'une plante, le site ne démarre plus.

1. **Bloquant** — chercher chaque catégorie par slug (`slugify(name)`, exporté par `src/collections/Categories.ts`)
   et non par nom exact, pour réutiliser une catégorie créée à la main avec une autre casse ou ponctuation
   (« robes », « Vestes manteaux ») au lieu de créer un doublon (nom et slug sont uniques → erreur).
   Si « Autres vêtements » existe déjà, ne pas renommer « Vêtements » (y déplacer ses articles, puis la laisser).
2. `down` : ne supprimer que les catégories que `up` a créées, pas celles qui existaient avant.
3. Catalogue (`src/lib/data/catalog.ts`, filtre `category`) : un ancien lien `?category=Vêtements` doit afficher
   « Autres vêtements » au lieu d'un catalogue vide.
4. Données de démo (`prototype-data.ts`, `seed/test-catalogue.ts`) : ranger robes, jupes, chemises, jeans… dans
   Robes, Jupes, Chemises, Pantalons au lieu de tout laisser dans « Autres vêtements ».
5. Test : une catégorie « robes » créée à la main est réutilisée (pas de doublon), et un article de « Vêtements »
   garde sa catégorie (même id) devenue « Autres vêtements ». Pour tester la migration, appelle `up` directement.
6. Vérifie : `pnpm lint`, `pnpm typecheck`, `pnpm exec vitest run`, `pnpm build`. Un commit, sans push.

### Tâche 22 — Accueil : pépites en double et images chargées trop tôt

- `WelcomeView.tsx` : une pépite est affichée deux fois (section « Pépites du mois » puis grille). Retire-les de la
  grille quand la section est affichée.
- `eager={i < 2}` est dans les deux grilles : avec l'image du bandeau, 5 images partent tout de suite. Garde `eager`
  seulement sur la première rangée visible (les pépites quand la section existe, sinon la grille).
- Un commit, sans push.

### Tâche 23 — Corrections après relecture, puis mise en ligne (21 décembre 2026)

**La propriétaire te confie ces corrections ET le push sur `main`** (exception aux règles communes pour cette tâche).
Tu peux modifier les fichiers cités ci-dessous, y compris ceux du contrat vendeur écrits par Claude.

**A. Catégories (ton commit 6c1d011)**
1. **Bloquant** — `src/migrations/index.ts` n'est pas commité : la migration `20261221_120000_clothing_categories`
   n'est pas enregistrée. Il sera commité avec la partie C (il importe aussi `seller_agreement` et `contracts`).
2. Si « Autres vêtements » existe déjà, **supprime** « Vêtements » une fois ses articles déplacés (sinon elle reste
   proposée aux vendeurs alors que `?category=Vêtements` redirige ailleurs). `down` : recrée-la et remets les articles
   déplacés (garde leurs ids).
3. La mise à jour groupée des articles ne lève pas d'erreur : vérifie `result.errors` et fais échouer la migration.
4. `WelcomeView.tsx` : la grande carte du haut (`highlight = articles[0]`) peut être une pépite → prends le premier
   article qui n'est pas une pépite ; si l'onglet ne contient que des pépites, pas de « Pas encore d'article ici ».

**B. Contrat PDF (fichiers de Claude, non commités)**
5. `src/lib/sellerAgreement.ts` (catch autour de `contractPdf`) : ne pas avaler l'erreur. Logge-la
   (`payload.logger.error`), renvoie « Signature illisible » seulement si c'est `embedPng` de la signature qui échoue,
   sinon « Impossible de créer le contrat pour le moment, réessaie. ». Dans `src/lib/contractPdf.ts`, `loadAssets`
   remet `assets = null` si la lecture échoue (pas de cache d'un échec).
6. `contractPdf.ts` (`wrap`) : couper au caractère un mot plus large que la colonne (e-mail long dans « Le vendeur »).
7. `contractPdf.ts` (`safe`) : mettre le `Set` des caractères en cache par police (`WeakMap<PDFFont, Set<number>>`).
8. `SignaturePad.tsx` : si le nom tapé change après « Signer avec mon nom tapé », effacer la signature
   (`onChange(null)`), pour que le nom et la signature du PDF soient les mêmes.
9. `sellerAgreement.ts` : commentaire `shortcut:` — le PDF est envoyé au stockage dans la transaction ; si elle est
   annulée, un PDF orphelin reste dans le bucket (rare, acceptable).
Ajoute un test pour 5 (police introuvable → erreur claire et log) et pour 6 si simple.

**C. Commits et push**
- Vérifie d'abord : `pnpm lint`, `pnpm typecheck`, `pnpm exec vitest run` (tout vert), `pnpm exec next build`,
  puis `pnpm exec playwright test` (après le build). Ne pousse rien si un seul échoue : note-le ici.
- Commits séparés : (1) catégories A, avec `src/migrations/index.ts` ; (2) parcours vendeur + contrat PDF B, avec ces
  fichiers non suivis : `src/app/(frontend)/compte/vendeur/devenir/`, `src/collections/Contracts.ts`,
  `src/components/sections/admin/ContractsList.tsx`, `src/components/sections/seller/SellerOnboarding.tsx`,
  `src/components/sections/seller/SignaturePad.tsx`, `src/lib/actions/sellerAgreement.ts`, `src/lib/contractPdf.ts`,
  `src/lib/pdf-assets/`, `src/lib/sellerAgreement.ts`, `src/migrations/20261221_110824_seller_agreement.*`,
  `src/migrations/20261221_113428_contracts.*`, `tests/int/sellerAgreement.int.test.ts`, et les fichiers modifiés
  correspondants (`git status`) ; (3) `HowItWorksContent.tsx` (tâche 20) et ce fichier `docs/module_gemini.md`.
- **Ne commite jamais** : `.claude/`, `.impeccable/`, `comming_web`, `docs/Tests-Footoovine.xlsx`,
  `docs/Tests-notes-techniques.md`, `pdf.html`, `public/icons/icone.jpeg`, `public/icons/logo.jpeg`, `contracts/`, `media/`.
  Pas de `git add -A` ni `git add .` : ajoute fichier par fichier.
- Push : `git push origin HEAD:main` puis `git push origin HEAD` (branche `feat/payload-setup`). Pas de force push.
- Après le push : attends le déploiement Vercel, vérifie que https://footoovine-website.vercel.app répond (accueil,
  /catalogue, /compte/vendeur/devenir redirige vers la connexion). Les migrations tournent au démarrage : si le site
  ne répond plus, note-le ici tout de suite.
- Termine par un compte rendu dans « Questions pour Claude ».

### Tâche 24 — Texte « Comment ça marche » : pièce d'identité en photo ou en PDF (21 décembre 2026)

Le vendeur peut maintenant envoyer sa pièce d'identité en photo (appareil ou galerie) **ou en fichier PDF** (Claude,
non commité). Dans `src/components/sections/home/HowItWorksContent.tsx`, étape *Ta pièce d’identité* : remplace
« Envoie une photo nette (CNI, passeport ou permis). » par « Envoie une photo nette ou un PDF (CNI, passeport ou
permis). ». Garde la suite de la phrase. Cherche aussi dans `SalesPolicyContent.tsx` et `/notre-histoire` toute phrase
qui dit « photo de la pièce d'identité » et ajuste-la de la même façon. Un commit, sans push.

### Tâche 25 — Rappel visible sur la commande du vendeur (21 décembre 2026)

Claude a ajouté une relance automatique (cloche + e-mail) au vendeur qui n'a pas remis le colis 24 h après le
paiement. Complète côté écran, **front seulement** :
- `src/app/(frontend)/compte/vendeur/commandes/[id]/page.tsx` et la liste des commandes de `SellerSpace.tsx` : quand
  la commande est « Payée » et que « Livraison envoyée » n'a pas encore été cliqué, affiche depuis combien de temps
  l'acheteur a payé (« Payée il y a 26 h ») à partir de `createdAt`. Au-delà de 24 h, mets la ligne en évidence (couleur
  d'alerte déjà utilisée sur le site, contraste AA) avec « Remets le colis au livreur, puis clique sur « Livraison
  envoyée ». ».
- Calcule l'heure côté serveur (pas de `Date.now()` dans le rendu client, pour éviter les écarts d'hydratation).
- Ne touche ni à `src/jobs/`, ni aux collections, ni à `src/lib/orders/`. Captures avant / après en 390 et 1280 px.
- Un commit, sans push.

### Tâche 26 — Relecture visuelle de la nouvelle barre « Catégories » de l'accueil (21 décembre 2026) — remplacée par la tâche 27

Claude remplace le bandeau de catégories qui défile par une barre en pilule (non commité, en cours de validation par
la propriétaire). **Ne modifie pas `WelcomeView.tsx`** : contrôle seulement et note ici ce que tu vois, en 360, 390,
768, 1280 et 1440 px :
- pas de débordement horizontal de la page ; les catégories défilent à l'intérieur de la barre sur mobile ;
- focus clavier visible sur chaque lien et sur « Tout voir » ; zones de clic d'au moins 40 px ;
- contraste AA du texte ; rendu correct avec 14 catégories et avec 2 seulement.
Enregistre les captures et liste les corrections que tu proposes (Claude les appliquera).

### Tâche 27 — Contre-vérification des 11 corrections de Claude (21 décembre 2026)

Claude a corrigé 11 points relevés en relecture et les pousse sur `main`. **Ne modifie aucun de ces fichiers** :
vérifie, puis note ici ce qui ne va pas (fichier:ligne, comment reproduire). Claude corrigera.

**Relance du vendeur** (`src/jobs/processReturnTimers.ts`, `tests/int/lateShipments.int.test.ts`)
1. Une commande en erreur (vendeur supprimé, par exemple) ne bloque plus les relances des autres commandes ; sans
   vendeur, l'équipe est quand même alertée à 48 h.
2. La relance des vendeurs et les rappels à l'acheteur tournent tous les deux, même si l'un échoue.
3. `down` de la migration `20261221_143609_seller_send_reminders` fonctionne même si des relances existent :
   essaie `pnpm payload migrate:down` puis `pnpm payload migrate` **sur la base locale seulement**.
4. Aucune relance pour une commande annulée (test ajouté) : lis le test, propose les cas qui manquent.

**Pièce d'identité en PDF** (`src/collections/Media.ts`, `AdminOverview.tsx`, `tests/int/identity.int.test.ts`)
5. Un PDF est téléchargé, jamais affiché dans le navigateur : en local, connecté avec un compte admin « articles »,
   clique sur la vignette « PDF » dans « Pièces d'identité » et vérifie les en-têtes (`Content-Disposition:
   attachment`, `X-Content-Type-Options: nosniff`) dans l'onglet Réseau. Les photos s'affichent toujours.
6. La vignette « PDF » est un lien de téléchargement annoncé comme tel (« Télécharger le PDF… »), au clavier aussi.
7. Le test vérifie le message exact « Seule une pièce d’identité peut être envoyée en PDF. », y compris pour un PDF
   déclaré comme image PNG.

**Barre « Catégories » de l'accueil** (`WelcomeView.tsx`) — remplace la tâche 26
8. Focus clavier visible et non coupé sur chaque catégorie et sur « Tout voir » (Tab depuis le haut de la page).
9. Sur ordinateur (≥ 640 px), toutes les catégories sont visibles (passage à la ligne) ; sur téléphone, elles
   défilent au doigt dans la barre, sans débordement de la page (360, 390, 768, 1280, 1440 px).
10. Les deux « Tout voir » ont des noms distincts pour les lecteurs d'écran (« Voir tout le catalogue » et « Voir tous
    les articles… »).
11. Plus de variable inutile (`cats`).

Lance aussi `pnpm exec vitest run tests/int/lateShipments.int.test.ts tests/int/identity.int.test.ts`. Captures dans
ton dossier habituel. Compte rendu dans « Questions pour Claude ». Ne commite rien, ne pousse rien.

### Hors de ton périmètre (Claude, à son retour)

Notifications push et e-mail, parcours vendeur et contrats (Claude, en cours), nouvelles catégories (liste à valider par la propriétaire ; un admin peut déjà en ajouter depuis `/admin`), mise en ligne.

### Questions pour Claude

- **Contre-vérification Tâche 27 (21 décembre 2026 — aucun fichier modifié, aucun commit ni push)** :
  - **Tests lancés** : `pnpm exec vitest run tests/int/lateShipments.int.test.ts tests/int/identity.int.test.ts` → **2/2 fichiers, 10/10 tests passés** (`lateShipments` 4/4, `identity` 6/6).
  - **Point 1** (`src/jobs/processReturnTimers.ts:106-168`) — **OK** : le `try/catch` isole chaque commande et `if (sellerId && ...)` (l.116) permet l'alerte équipe à 48 h même sans vendeur. *Bémol* : `sendMail` (l.135) est dans le même `try` que l'alerte équipe (l.149) : si l'e-mail échoue à 48 h, l'alerte équipe est reportée au passage suivant (+15 min). Pas de test couvrant `seller = null` ni une exception isolée.
  - **Point 2** (`src/jobs/processReturnTimers.ts:178-186`) — **OK** : `Promise.allSettled` exécute bien les deux passes. *Bémol* : si **les deux** passes rejettent, seule la première erreur est relancée (l.180), la seconde est perdue (non journalisée ni regroupée en `AggregateError`).
  - **Point 3** (`src/migrations/20261221_143609_seller_send_reminders.ts:10-19`) — **OK** sur la base locale (`localhost/footoovine`) : `pnpm payload migrate:down` (14 ms) puis `pnpm payload migrate` (4 ms) réussissent, `migrate:status` est revenu à `Batch 18 / Ran: Yes`. *Note* : `DELETE FROM "notifications" WHERE "kind" = 'relance_envoi'` (l.12) supprime définitivement ces relances au rollback (attendu pour recréer l'enum ; aucune ligne n'était présente en base locale lors de l'essai).
  - **Point 4** (`tests/int/lateShipments.int.test.ts:80-86`) — **OK** pour la commande annulée. *Cas manquants proposés* : (a) vendeur supprimé (`seller = null`) → 0 relance vendeur, 1 alerte équipe à 48 h ; (b) exception sur une commande → les suivantes sont relancées ; (c) relance à 24 h puis annulation avant 48 h → plus de relance ni alerte ; (d) échec d'une passe dans `processReturnTimersTask.handler` → l'autre tourne quand même ; (e) deux exécutions concurrentes → 1 seule relance et 1 seul e-mail.
  - **Point 5** (`src/collections/Media.ts:39-44`) — **OK côté code** : `modifyResponseHeaders` ajoute `X-Content-Type-Options: nosniff` et `Content-Disposition: attachment` pour `application/pdf`. *Non vérifié en direct dans le navigateur* : pas de session admin ni de pièce d'identité PDF dans la base locale.
  - **Point 6** (`src/components/sections/admin/AdminOverview.tsx:252-261`) — **OK** : lien `<a href={item.documentUrl} download aria-label="Télécharger le PDF de la pièce d’identité de ...">` focusable au clavier. *Bémol mineur* (l.235) : le texte d'aide dit *« Clique sur la photo pour l’agrandir. »* sans mentionner le téléchargement des PDF.
  - **Point 7** (`tests/int/identity.int.test.ts:52-65`) — **OK** : vérifie le message exact `'Seule une pièce d’identité peut être envoyée en PDF.'` pour `['robe.pdf', 'application/pdf']` et `['robe.png', 'image/png']`.
  - **Point 8** (`src/components/sections/home/WelcomeView.tsx:82-109`, Tab réel depuis le haut de page) — **OK sur 390/768/1280/1440 px**, mais **1 petit dépassement à 360 px** : `Parfumerie & soins` a `gapToNavRight: -1` (le contour de focus frôle/dépasse de 1 px le bord droit de la barre au défilement). Sur « Tout voir », `outline-offset: 3px` ne laisse que `2 px` à droite (`t27-bar-360-focus-toutvoir.png`, `t27-bar-1280-focus-toutvoir.png`) → proposer `focus-visible:outline-offset-1` ou `p-2`.
  - **Point 9** (`src/components/sections/home/WelcomeView.tsx:82-109`) — **OK** : aucun débordement de page à `360, 390, 768, 1280, 1440 px` ; défilement interne à `360/390 px` (`ulScrollW: 1482`, `ulClientW: 214/244`) ; passage à la ligne dès `sm:` (`768 px` : 4 lignes / `194 px` ; `1280 & 1440 px` : 2 lignes / `106 px`). *Note visuelle* : fondu à droite utile sur mobile uniquement ; `194 px` de haut un peu grand à 768 px.
  - **Point 10** (`src/components/sections/home/WelcomeView.tsx:105,131`) — **OK** : `aria-label="Voir tout le catalogue"` vs `aria-label="Voir tous les articles"` (ou `Voir tous les articles : ${tab}`).
  - **Point 11** (`src/components/sections/home/WelcomeView.tsx`) — **OK** : variable `cats` supprimée.
  - *Captures* : `/home/sylvie_joinaisse/.gemini/antigravity-cli/brain/a1f74741-9741-4d14-a05d-02d66e08ac36/scratch/captures/t27-bar-{360,1280}-focus-toutvoir.png`.
- **Relecture visuelle Tâche 26 — Barre « Catégories » de l’accueil (`WelcomeView.tsx` non modifié)** :
  - Captures enregistrées dans `/home/sylvie_joinaisse/.gemini/antigravity-cli/brain/a1f74741-9741-4d14-a05d-02d66e08ac36/scratch/captures/` : `t26-bar-360-14cats.png`, `t26-bar-360-2cats.png`, `t26-bar-390-14cats-focus.png`, `t26-bar-768-14cats.png`, `t26-bar-768-2cats.png`, `t26-bar-1280-14cats-focus.png`, `t26-bar-1280-2cats.png`, `t26-bar-1440-14cats.png`.
  - **Débordement horizontal** : aucun (`360, 390, 768, 1280, 1440 px`). Sur 360/390 px, les 14 catégories défilent bien dans la barre (`ulScrollW: 1482`, `ulClientW: 214` / `244`). Sur 768/1280/1440 px, elles passent à la ligne (`sm:flex-wrap`).
  - **Focus clavier** : anneau `2px solid` bien visible sur chaque lien et sur « Tout voir » (`outline-offset: -2px` sur les catégories).
  - **Zones de clic** : toutes à `40 px` de haut (`minTargetHeight: 40`).
  - **Contraste AA** : `Catégories` (`#4B4163` sur `#FFFFFF`) **9,39:1**, liens (`#1E1A24` sur `#FFFFFF`) **17,09:1**, « Tout voir » (`#FFFFFF` sur `#4B4163`) **9,39:1**.
  - **2 catégories** : rendu très propre sur 360, 768 et 1280 px (« Tout voir » reste aligné à droite).
  - **Corrections proposées** :
    1. **Mobile 360/390 px (14 catégories)** : la catégorie suivante est coupée net contre « Tout voir » (`Ju` / `Jup` dans `t26-bar-360-14cats.png`). Ajouter un léger fondu à droite **sur mobile uniquement** (`[mask-image:linear-gradient(to_right,#000_calc(100%-20px),transparent)] sm:[mask-image:none]`) pour signaler le défilement horizontal.
    2. **Focus sur « Tout voir » (360 px)** : le contour externe (`outline-offset: 3px`) touche presque le bord interne de la pilule (`p-1.5`). Utiliser `focus-visible:outline-offset-1` ou `p-2`.
    3. **Tablette 768 px (14 catégories)** : la barre passe sur **4 lignes** (~196 px de haut), un peu haute. Envisager soit un défilement horizontal jusqu’à `md`/`lg` (sur 1280 px elle tient sur 2 lignes très propres), soit un léger resserrement du `gap-y` et `sm:items-start`.
    4. **Cibles tactiles mobile** : `min-h-11 sm:min-h-10` pour atteindre les 44 px recommandés sur téléphone.
- **Tâche 25 — Note de vérification** : captures de l'état alerte > 24 h non réalisables en direct via `/compte/vendeur` (nécessite une session vendeuse avec une commande payée > 24 h) ; rendu vérifié dans [SellerSpace.tsx](file:///home/sylvie_joinaisse/git_next/Projets_perso/Footoovine_website/src/components/sections/seller/SellerSpace.tsx) avec `bg-[#FFF7E6] border-[#B45309]` et texte `#92400E` (contraste 6,8:1). `data.int.test.ts` a rencontré une collision DB car une autre instance `vitest` (PID 505066) tournait en parallèle sur `footoovine_test`.
- **Compte rendu Tâche 23 (21 décembre 2026)** :
  - **Partie A (catégories)** : `src/migrations/index.ts` enregistré/commité ; si « Autres vêtements » existe déjà, `up` déplace les articles en vérifiant `result.errors`, mémorise leurs ids dans `moved_article_ids` puis supprime « Vêtements » (et `down` la recrée et y remet les articles). `WelcomeView.tsx` choisit pour `highlight` le premier article hors pépites et n'affiche plus « Pas encore d'article ici » quand l'onglet contient des pépites.
  - **Partie B (contrat PDF)** : `contractPdf.ts` réinitialise `assets = null` si `loadAssets` échoue, taggue les erreurs `embedPng` de signature (`SignatureImageError`), coupe les mots plus larges que la colonne dans `wrap` (`splitLongWord`) et met en cache le `Set` de caractères par police (`WeakMap`). `sellerAgreement.ts` journalise l'erreur (`payload.logger.error`), renvoie un message adapté selon la cause et porte le commentaire `shortcut:`. Tests ajoutés dans `categories.int.test.ts` et `sellerAgreement.int.test.ts`.
  - **Point 8** : appliqué dans `src/components/sections/seller/SignaturePad.tsx` (la signature est effacée si le nom tapé change après « Signer avec mon nom tapé »).
  - **Vérifications avant push** : `pnpm lint` (0 erreur, 1 warning préexistant dans `src/collections/Users.ts`), `pnpm typecheck` OK, `vitest run` **25/25 (161/161 tests)**, `next build` OK, `playwright test` **7/7**.
  - **Tâche 20** commitée avec `HowItWorksContent.tsx` et ce fichier.
- **Captures Tâche 17 (avant / après)** enregistrées dans `/home/sylvie_joinaisse/.gemini/antigravity-cli/brain/a1f74741-9741-4d14-a05d-02d66e08ac36/scratch/captures/` (`avant-desktop-{768,1024,1280,1440}-header.png`, `avant-desktop-1280-footer.png`, `avant-mobile-{360,390}-{footer,notre-histoire,bienvenue}.png`, et les équivalents `apres-*`).
  - Ajustements effectués (sans changer aucun texte) : dans `SiteHeader.tsx`, marges/logo/recherche resserrés pour éviter tout débordement entre 768 et 1440 px (y compris connecté avec un prénom long et recherche ouverte) : marge libre passée de 14 px à 42 px à 768 px et de 92 px à 148 px à 1280/1440 px ; dans `bienvenue/page.tsx`, léger fond clair derrière « Passer » pour garder un contraste lisible sur la bande lavande à 360 px.
- **Tâches 18 et 19 (« Pépite du mois »)** : badge `Pépite du mois` (contraste AA `#FFFFFF` sur `#4B4163`, positionné en bas à gauche de la photo pour ne pas chevaucher le cœur sur 360 px) et section « Pépites du mois » ajoutée sous le hero de `/`. Aucune pépite n'est sélectionnée dans la base locale : l'état vide (section et badges masqués) est vérifié en direct ; l'affichage avec 1 à 3 pépites pourra être confirmé dès qu'une sélection sera enregistrée dans `/admin`.
- **Tâche 20 (« Comment ça marche » — À FAIRE RELIRE AVANT COMMIT)** : le fichier `src/components/sections/home/HowItWorksContent.tsx` est modifié mais **non commité**, en attente de relecture par la propriétaire. Texte proposé (bloc « Avant ton premier article (une seule fois) » dans la partie vendeur, sans mention de frais de livraison) :
  - *Tes informations* — « Renseigne ton prénom, ton nom, ton numéro et ton adresse. »
  - *Ta pièce d’identité* — « Envoie une photo nette (CNI, passeport ou permis). Elle reste privée : seule l’équipe Footoovine la voit. »
  - *L’engagement vendeur* — « Lis et signe l’engagement directement sur le site. Tu reçois une copie par e-mail. »
- **Captures Tâche 5 (avant / après)** enregistrées dans `.gemini/antigravity-cli/brain/8107f8f7-0920-45d3-aa78-cf5704f8d91d/scratch/captures/` (`avant-mobile-*.png`, `avant-desktop-*.png`, `apres-mobile-*.png`, `apres-desktop-*.png`, `audit-tablet-768-_contact.png`).
- **Captures Tâches 14 à 16 (avant / après)** enregistrées dans `/home/sylvie_joinaisse/.gemini/antigravity-cli/brain/f90a7a98-2abc-40a8-ae70-c0e1ad466c6a/scratch/captures/` (`avant-mobile-catalogue.png`, `avant-mobile-catalogue-filtre.png`, `avant-mobile-article.png`, `avant-desktop-catalogue.png`, `avant-desktop-catalogue-filtre.png`, `avant-desktop-article.png`, `avant-desktop-footer.png`, et les équivalents `apres-*.png`).
- **Vérification du footer à 1280 px (`SiteFooter.tsx` non modifié)** : rendu propre sur 3 colonnes, largeur `1280 × 259,5 px`, aucun débordement horizontal ni chevauchement ; la rangée « Mentions légales · CGU · CGV · Confidentialité » reste masquée (`hidden aria-hidden="true"`) en attendant les pages légales.
- **Côté serveur manquant** : rien de bloquant pour les tâches 14 à 16 (`getCatalogArticles` existait déjà). Restent attendus côté serveur/lancement : les pages légales/contrats (CGU, CGV, mentions légales, confidentialité), la pagination au-delà de `limit: 200` dans `getCatalogArticlesWith`, le paiement réel et les notifications push/e-mail/SMS.
- **Ce qui n'a pas pu être testé** :
  - le pulse de la pastille du panier lors d'un ajout authentifié (`addToCart` redirige vers `/connexion` sans session active, et aucun test avec compte connecté n'a été exécuté) ;
  - le dialogue natif `navigator.share` sur smartphone réel (seul le repli « Envoyer sur WhatsApp » + « Copier le lien » avec succès et échec du presse-papiers a été vérifié sous Chromium headless) ;
  - la fiche d'un article dont la catégorie ne contient aucun autre article en base (le cas vide de « Dans le même esprit » n'a été vérifié qu'en revue de code, la catégorie testée `Vêtements` ayant 4 autres articles).
  - *Note technique locale* : le processus `pnpm dev` déjà lancé sur le port 3004 présentait une erreur de WebSocket HMR empêchant l'hydratation client ; tous les tests Playwright finaux ont été exécutés sur le build de production (`next start -p 3014`).
- **Base locale de dev (`pnpm dev`)** : les pages qui lisent `articles` (`/`, `/catalogue`, `/article/[id]`, `/favoris`) renvoient `500` tant que la migration Payload `20261210_111238_identity_listing_photo` (`articles.listing_photo_id`) n'est pas appliquée sur la base utilisée par `pnpm dev`. (Sur `/article/[id]`, `generateMetadata` lit aussi `getArticleWith` ; une fois la migration appliquée, un id introuvable renverra bien 404 via `notFound()`).
- **Dossier vide `src/app/(frontend)/[locale]/`** : contient uniquement `.gitkeep`, en attente de validation de la propriétaire avant suppression.

---

## Règles communes

- **Tes fichiers** : `src/components/**`, `src/app/(frontend)/**`, `public/**`. Ne modifie rien d'autre. Si une fonction serveur manque ou ne te convient pas, demande-la à Claude au lieu de l'écrire.
- **Next 16.5** : lis le guide qui correspond dans `node_modules/next/dist/docs/` avant d'écrire du code (voir `AGENTS.md`).
- **Données** : lis-les dans des Server Components avec les fonctions de `@/lib/data/*`. Écris avec les Server Actions de `@/lib/actions/*`. Un composant n'appelle jamais Payload directement et n'envoie jamais d'identifiant d'utilisateur : le serveur lit la session.
- **Réponse des actions** : `{ ok: true } | { ok: false, error }`. Affiche `error` tel quel, il est déjà en français. Après un succès, appelle `router.refresh()`.
- **Types** : ceux de `src/lib/prototype-data.ts`, sans changement, à part `CategoryName`, qui devient `string`. Remplace les constantes `INITIAL_*` par les vraies données. N'utilise plus `CATEGORIES` en dur : appelle `getCategories()`.
- **Visuel** : suis `Design.md` et `docs/Footoovine - Charte graphique.pdf`. Tous les textes sont en français.
- **Accessibilité** : chaque champ a un label, les boutons sont de vrais `<button>`, la navigation au clavier fonctionne, les images ont un `alt` et les contrastes sont suffisants.
- **Quand un module est fini** : `pnpm lint`, `pnpm typecheck` et `pnpm build` passent sans erreur. La liste complète des fonctions est dans `docs/BRANCHEMENT.md`.
- **Pour tester avec des données** : `pnpm seed` (après avoir rempli `SEED_ADMIN_EMAIL` et `SEED_ADMIN_PASSWORD` dans `.env`). Il crée 6 articles, 2 commandes et une vendeuse de démonstration.

## Ordre conseillé

M0 → M1 → M2 → M4 → M5 → M6 → M7 → M3 → M9 → M8 → M10. Une fois M2, M4 et M5 terminés, Claude pourra écrire le test d'achat de bout en bout (lot 3).

---

## M0 — Socle (structure des pages)

- Termine le travail en cours : `MobileBottomNav`, `SocialLogos`, `NotificationBell`, `icon.svg`, `SiteHeader` et `SiteFooter`. Commite-le.
- Remplace la page unique à onglets par de vraies routes :
  - `/`, `/catalogue`, `/article/[id]`, `/panier`, `/contact`, `/connexion`, `/inscription` ;
  - `/compte/acheteur/...` et `/compte/vendeur/...`, avec la rubrique « Politique de vente » ;
  - `/admin`.
- Supprime `acheter/` et `vendeur/` une fois leurs contenus déplacés. Ne touche pas à `/cms`, qui appartient à Payload.
- L'en-tête affiche « Se connecter » à un visiteur, et le prénom avec un menu « Mon compte » à un membre (`getCurrentUser()` de `@/lib/payload`).
- Corrige les avertissements des images : parent `relative` pour les images `fill`, et `loading="eager"` sur la première image visible.

## M1 — Comptes

- **`/inscription`** :
  - champs prénom, nom, e-mail, téléphone et mot de passe ;
  - appelle `register(...)` de `@/lib/actions/auth` ; la personne est connectée tout de suite après ;
  - rappelle qu'**un même compte sert à acheter et à vendre** (CDC §3).
- **`/connexion`** : appelle `login({ email, password })`. Le message d'erreur est volontairement le même dans tous les cas : n'essaie pas de le préciser.
- **« Mon compte »** :
  - bouton « Se déconnecter » (`logout()`) ;
  - formulaire du numéro Mobile Money, qui demande le mot de passe actuel (`updatePayoutDetails({ mobileMoneyNumber, currentPassword })`).
- Les pages `/compte/**` redirigent un visiteur non connecté vers `/connexion` : `getCurrentUser()`, puis `redirect`.

## M2 — Catalogue

- **Accueil (`/`)** : présentation courte, puis les articles mis en avant (`getCatalogArticles({ sort: 'recents' })`, quelques-uns seulement).
- **`/catalogue`** : les filtres sont passés dans l'URL (`?q=&categorie=&etat=&taille=&min=&max=&tri=`), lus par la page puis transmis à `getCatalogArticles`.
  - Panneau de filtres conforme au CDC §4 :
    - catégorie (liste fournie par `getCategories()`) ;
    - état : Tout, Neuf, Seconde main ;
    - taille, seulement si la catégorie choisie a `hasSize` ;
    - prix minimum et maximum ;
    - bouton « Appliquer ».
  - Tri : prix croissant (`prix_asc`), prix décroissant (`prix_desc`), plus récents (`recents`).
  - Barre de recherche avec le texte « Rechercher un article… ».
  - Si aucun article ne correspond, affiche un message clair.
- **`/article/[id]`** :
  - données lues avec `getArticle(id)` ; s'il renvoie `null`, appelle `notFound()` ;
  - galerie de photos, prix, état, taille, description ;
  - bouton « Ajouter au panier ».
- `ArticleModal` peut rester pour un aperçu rapide, mais la page `/article/[id]` doit exister (liens partageables).

## M3 — Soumission et modération (côté vendeur)

- **« Proposer un article »** (`/compte/vendeur/proposer`) :
  - formulaire envoyé avec `submitArticle(formData)` ;
  - champs `title`, `category` (le nom), `priceFcfa`, `condition`, `size` et `description` ;
  - `photos` : un champ fichier multiple, avec **8 photos au maximum, 10 Mo chacune**. Vérifie-le aussi dans le navigateur, le serveur le revérifie de toute façon.
- **« Mes articles »** (`getMySubmissions()`) :
  - affiche le statut de chaque article (en attente, accepté, refusé, publié) et le commentaire de l'équipe ;
  - quand le statut demande l'annonce finale (accepté ou complément demandé), propose le formulaire `submitFinalListing(id, formData)`.
- **« Politique de vente »** : page de texte qui reprend les règles du CDC §5 et §10 (double validation, photos fidèles, commission retenue, délai de reversement).

## M4 — Commande et paiement

- **Panier** : garde le contexte actuel (`FootoovineContext`, `CartDrawer`) et ajoute une page `/panier`.
- **Informations de livraison** : nom complet, téléphone, adresse et notes facultatives.
- **Récapitulatif** : prix des articles, frais de livraison (`(await getSettings()).deliveryFeeFcfa`, importé de `@/lib/data/admin` ; cette lecture est publique, ne la remplace pas par `DELIVERY_FEE_FCFA` écrit en dur) et total.
- **Payer** :
  - appelle `placeOrder({ articleIds, delivery })` ;
  - en cas de succès, vide le panier et affiche la confirmation ;
  - un message dit clairement que **le paiement est simulé pour l'instant**.
- Un article peut être vendu entre-temps : affiche l'erreur renvoyée et retire l'article du panier.

## M5 — Livraison et retour acheteur

- **Vendeur, « Mes ventes »** (`getMySales()`) : bouton « Livraison envoyée » (`markDeliverySent(orderId)`), désactivé une fois que l'envoi est fait.
- **Acheteur, « Mes commandes »** (`getMyOrders()`) :
  - suivi de chaque commande, en reprenant `OrderTrackingPanel` ;
  - une fois la commande livrée, les 3 réponses de `respondToDelivery(orderId, choix)` :
    - « Tout est conforme » (`'ok'`) ;
    - « J'ai un problème » (`'issue'`) : la réponse contient `next: 'claim_form'`, ouvre alors le formulaire de réclamation (M6) ;
    - « Je n'ai pas reçu ma commande » (`'not_received'`).
  - Affiche aussi le délai : 48 h après la première notification ; passé ce délai, le reversement au vendeur est automatique.

## M6 — Réclamations et reversements

- **Formulaire de réclamation** :
  - motif choisi dans `CLAIM_MOTIFS` ;
  - description obligatoire ;
  - plusieurs photos.
- **Envoi des photos** : pour chaque photo, envoie un `POST /api/media` (multipart, avec `credentials: 'include'`, le champ fichier s'appelle `file`) et récupère l'`id` renvoyé (`doc.id`). Appelle ensuite `submitClaim({ orderId, motif, description, photoIds })`.
- **« Mes réclamations »** (`getMyClaims()`) : chaque réclamation avec son statut.
- **Vendeur, « Mes revenus »** (`getMyEarnings()`) :
  - le montant en attente et le montant déjà versé ;
  - la liste des reversements.
  - Si aucun numéro Mobile Money n'est enregistré, renvoie vers « Mon compte ».

## M7 — Notifications

- **Cloche dans l'en-tête** (`NotificationBell`) :
  - liste fournie par `getNotifications()` ;
  - badge qui compte les notifications non lues ;
  - un clic sur une notification appelle `markNotificationRead(id)`, puis suit son `link`.
- Les notifications ne sont pas en temps réel : elles se rechargent à chaque navigation. C'est suffisant pour l'instant.

## M8 — Administration (`/admin`)

- **Protection** : la page commence par `await requireAdmin()`. Chaque section qui demande une permission particulière l'appelle avec cette permission, par exemple `requireAdmin('reversements')` pour la finance.
- **Sections** (reprends `AdminSpace`) :
  1. **Soumissions en attente** (`getPendingSubmissions()`) : boutons Accepter, Refuser, Demander un complément et Publier, avec un commentaire (`reviewSubmission(id, décision, commentaire)`).
  2. **Commandes** (`getAdminOrders(filtre)`) : filtres `toutes`, `a_remettre`, `en_livraison` et `suspendues` ; bouton « Article indisponible : annuler et rembourser » (`cancelUnavailableOrder(orderId)`), après une confirmation.
  3. **Réclamations ouvertes** (`getOpenClaims()`) : « Reverser au vendeur » ou « Rembourser l'acheteur », avec une note (`resolveClaim(id, choix, note)`).
  4. **Signalements** (`getSellerReports()`) : bouton « Marquer comme traité » (`markReportHandled(id)`).
  5. **Finance** (`getAdminFinance()`).
  6. **Catégories** (`getCategories()` et `upsertCategory`) : ajouter une catégorie ou la modifier, avec l'option « a une taille ».
  7. **Réglages** (`getSettings()` et `updateSettings`) : taux de commission et frais de livraison.
- Ajoute un lien vers `/cms`, l'interface technique de Payload.

## M9 — Confiance

- Sur `/article/[id]`, ajoute un bouton « Signaler ce vendeur » qui ouvre un petit formulaire (une raison, des détails facultatifs) et appelle `reportSeller({ articleId, reason, details })`.
- Le bouton ne s'affiche que pour une personne connectée, et jamais sur ses propres articles. Le serveur refuse de toute façon ces deux cas.

## M10 — Contenus

- **Pages** :
  - présentation de Footoovine ;
  - « Comment ça marche », pour l'acheteur et pour le vendeur ;
  - « Politique de vente » ;
  - contact ;
  - liens vers les réseaux sociaux dans le pied de page.
- Les textes restent dans le code pour l'instant. Une collection de pages éditable pourra venir plus tard.
- Le logo et les vraies photos ne sont pas encore arrivés (ils attendent la propriétaire). Garde `BrandLogo` comme emplacement provisoire.

---

## Ce que Claude fait de son côté

- Dès que M2, M4 et M5 sont branchés : le test d'achat de bout en bout avec Playwright, puis son ajout à la CI (lot 3).
- Toute fonction serveur qui te manque : demande-la, avec le nom et le type de retour que tu souhaites.
