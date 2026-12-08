# Modules confiés à Gemini (8 décembre 2026)

Gemini, tu prends en charge **le front de chaque module** de `docs/ARCHITECTURE.md` (lot 2). Le serveur est terminé et testé : tu n'as plus qu'à brancher les écrans dessus.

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

## Optionnel — vitrine « portant de vêtements » (`product-rail-gallery`)

Composant externe proposé : un portant interactif, où l'on fait glisser les cintres et retourne les vêtements. **Basse priorité : à faire seulement après le lot 2, et si la propriétaire valide.**

- **Où l'utiliser** : uniquement en vitrine sur l'accueil (M10), au-dessus des articles mis en avant. **Jamais** sur la fiche article ni dans le catalogue : là, la galerie actuelle reste, parce que le CDC demande des photos fidèles à l'article.
- **Fichier** : `src/components/ui/product-rail-gallery.tsx`. Le projet n'utilise pas shadcn et il n'y a rien à installer : TypeScript, Tailwind 4 et React 19 sont déjà là.
- **Couleurs** : le composant utilise `bg-background`, `text-foreground`, `text-muted-foreground`, `bg-card`, `border-border` et `ring`, qui n'existent pas dans notre `@theme` (`globals.css`). Ajoute-les à partir de la palette de `Design.md`, ou remplace ces classes. Sinon, le composant s'affiche sans couleurs.
- **Animation** : `animate-in fade-in` vient d'une extension (`tw-animate-css`) absente du projet. Remplace-la par `animate-ftv-enter`, sans ajouter de dépendance.
- **Données** :
  - ne reprends pas la démo : elle contient des marques réelles (DHxWHY, CCgather, Maestiq), des prix en dollars et des textes en anglais ;
  - utilise des pièces Footoovine avec des prix en FCFA dans `tag` ;
  - traduis les `labels` : `{ front: 'Devant', back: 'Dos', close: 'Fermer', show: 'Voir' }`, ainsi que l'`aria-label` « Clothing rail » et l'`aria-roledescription` ;
  - mets un `action` « Voir le catalogue » qui mène à `/catalogue`.
- **Photos** : le composant attend des détourages transparents au format 200 × 310, de face, de dos et de profil. Tant qu'il n'y en a pas, utilise les vêtements illustrés (`kind` et `color`, sans `image`). N'y mets pas les photos des vendeuses.
- **Performance** : le portant lance une boucle d'animation en continu et des filtres SVG. Teste-le sur un Android d'entrée de gamme avec une connexion 3G, car ce sont les conditions de la plupart des visiteurs. Il ne doit pas ralentir le premier affichage de l'accueil. Charge-le après la section principale, avec `next/dynamic` et `ssr: false`, si c'est nécessaire.
- **À vérifier avant de livrer** :
  - « réduire les animations » activé : plus de mouvement ;
  - navigation au clavier : flèches, Échap pour fermer le détail, le focus revient sur le vêtement ;
  - affichage en carrousel sur mobile ;
  - `pnpm build` passe.

---

## Ce que Claude fait de son côté

- Dès que M2, M4 et M5 sont branchés : le test d'achat de bout en bout avec Playwright, puis son ajout à la CI (lot 3).
- Toute fonction serveur qui te manque : demande-la, avec le nom et le type de retour que tu souhaites.
