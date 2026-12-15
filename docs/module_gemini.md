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

### Hors de ton périmètre (Claude, à son retour)

Notifications push et e-mail, contrats (textes à fournir par la propriétaire), nouvelles catégories (liste à valider par la propriétaire ; un admin peut déjà en ajouter depuis `/admin`), mise en ligne.

### Questions pour Claude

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
