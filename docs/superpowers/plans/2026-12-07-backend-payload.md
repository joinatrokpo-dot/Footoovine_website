# Footoovine — Plan back-end (part Claude)

> **Pour les agents :** sous-skill requise : superpowers:subagent-driven-development (recommandé) ou superpowers:executing-plans. Les étapes utilisent des cases `- [ ]`.

**Objectif :** remplacer les données factices par un vrai back-end Payload 3 + Postgres qui applique les règles du cahier des charges (validation des articles, commandes, retour acheteur 6 h / 4 h / 48 h, réclamations, reversements, commission) et l'exposer au front de Gemini sous les types de `src/lib/prototype-data.ts`.

**Architecture :** Payload 3 tourne dans la même app Next (`src/app/(payload)`), base Postgres du `docker-compose.yml`. Les règles métier sont des **fonctions pures** dans `src/lib/rules/` (testées sans base) ; les collections, hooks et la tâche planifiée les appellent. Le front ne parle qu'à `src/lib/data/` (lectures) et `src/lib/actions/` (Server Actions), qui renvoient les types existants.

**Espace admin :** l'espace `/admin` du site (`AdminSpace`, conçu par la propriétaire) est **conservé** et devient le vrai back-office de l'équipe, branché sur `src/lib/data/admin.ts` et `src/lib/actions/admin.ts` (tâche 10). L'interface d'origine de Payload est déplacée sur **`/cms`** : réservée aux admins, elle sert de secours technique (corrections de données, comptes).

**Stack :** Next 16.5, Payload 3.94 (`payload`, `@payloadcms/next`, `@payloadcms/db-postgres`, `@payloadcms/ui`), `sharp`, `graphql`, Vitest, Playwright, pnpm, GitHub Actions.

**Spécifications :** `Cahier_des_charges_Footoovine_version_corrigee.pdf` (CDC), `Design.md` (charte), `docs/TACHES.md` (partage).

## Contraintes globales

- Ne toucher que les fichiers « Claude » de `docs/TACHES.md`. Jamais `src/components/**`, `src/app/(frontend)/**`, `public/**`.
- Lire `node_modules/next/dist/docs/` avant d'écrire du code Next (AGENTS.md).
- Montants en FCFA, entiers. Commission par défaut **30 %**, vendeur **70 %** ; exemple CDC : 5 000 → 1 500 / 3 500 ; 500 → 150 / 350.
- Frais de livraison **à la charge de l'acheteur, hors commission**. Valeur par défaut 1 000 FCFA (`DELIVERY_FEE_FCFA`).
- Statuts d'article affichés : `En attente de validation`, `Accepté`, `Refusé`, `Publié` (type `ArticleStatus`, inchangé).
- État : `Neuf` / `Seconde main`. Motifs de réclamation : les 5 de `CLAIM_MOTIFS`.
- Retour acheteur : 1re notification **6 h** après « Livraison envoyée », rappel **toutes les 4 h**, délai **48 h à compter de la 1re notification**.
- Les 3 réponses (texte exact) : « Oui, j'ai reçu mon colis, tout est bon. » / « Oui, j'ai reçu mon colis, mais il y a un problème. » / « Non, je n'ai pas reçu mon colis. »
- Pas d'OTP à la réception. Paiement **simulé** tant que le prestataire n'est pas choisi.
- Textes visibles en français. Secrets uniquement dans `.env` (jamais commité).

## Points d'attention de la relecture

Cas que le CDC implique sans les tester explicitement ; chacun a son test dans la tâche indiquée.

1. **Le taux de commission change après une vente** → les commandes passées gardent leur montant (taux figé sur la commande). Tâche 5.
2. **Deux acheteurs commandent le même article en même temps** → une seule commande réussit, l'autre reçoit « Article plus disponible ». Tâche 5.
3. **Réclamation ou non-réception ouverte, puis les 48 h passent** → aucun reversement automatique. Tâche 7.
4. **L'acheteur répond après le reversement automatique**, ou répond deux fois → la réponse est refusée, rien n'est payé deux fois. Tâche 7.
5. **La tâche planifiée tourne en retard** (serveur arrêté 12 h) → un seul rappel envoyé, pas trois d'un coup ; le délai de 48 h reste calculé depuis la 1re notification réelle. Tâche 6.

## Décisions prises par défaut (à valider par la propriétaire)

- **Panier multi-vendeurs** : à la validation, le panier est découpé en **une commande par vendeur** (chacune son « Livraison envoyée », son délai, son reversement), reliées par un `checkoutId`. Frais de livraison facturés **par commande**. *À confirmer.*
- **Double validation** : 1re validation → `Accepté` ; le vendeur envoie l'annonce finale → `En attente de validation` (étape `finale`) ; 2e validation → `Publié`. « Demander un complément » = retour en brouillon avec `adminFeedback`.
- **Rappels** : affichés sur le site uniquement (cloche). Pas d'e-mail ni de SMS au lancement.

---

## Structure des fichiers

```
src/payload.config.ts                 config Payload (db, collections, globals, jobs)
src/collections/{Users,Media,Categories,Articles,Orders,Claims,Notifications,Payouts,SellerReports}.ts
src/globals/Settings.ts                commissionRate, deliveryFeeFcfa
src/access/{isAdmin,hasPermission,ownOrAdmin}.ts
src/lib/rules/commission.ts            calcul commission (pur)
src/lib/rules/returnTimeline.ts        échéances 6 h / 4 h / 48 h (pur)
src/lib/rules/payoutDecision.ts        décision de reversement (pur)
src/lib/payment/simulated.ts           prestataire simulé (hold / release / refund)
src/hooks/                             hooks de collection (horodatage, notifications)
src/jobs/processReturnTimers.ts        tâche planifiée toutes les 15 min
src/lib/data/*.ts                      lectures serveur → types prototype-data
src/lib/actions/*.ts                   Server Actions appelées par le front
src/app/(payload)/**                   routes /cms et /api générées par Payload
seed/index.ts                          données de démo
tests/unit, tests/int, tests/e2e
.github/workflows/ci.yml
```

---

### Tâche 0 : Préalable de coordination (pas de code)

- [ ] `/admin` reste l'espace admin du site (`src/app/(frontend)/admin/`, non supprimé). Payload est configuré sur `/cms` pour ne pas entrer en conflit.
- [ ] Vérifier que `docker compose up -d` démarre Postgres et que `.env` contient `POSTGRES_PASSWORD`, `DATABASE_URL`, `PAYLOAD_SECRET`.

### Tâche 1 : Installer Payload, Users et `/cms`

**Fichiers :**
- Modifier : `package.json`, `next.config.ts` (envelopper avec `withPayload`), `tsconfig.json` (alias `@payload-config`)
- Créer : `src/payload.config.ts`, `src/collections/Users.ts`, `src/access/isAdmin.ts`, `src/access/hasPermission.ts`, `src/app/(payload)/**` (gabarit officiel, mais dossier `cms/[[...segments]]/` au lieu de `admin/` : `layout.tsx`, `cms/[[...segments]]/page.tsx`, `cms/importMap.js`, `api/[...slug]/route.ts`, `api/graphql/route.ts`, `custom.scss`) ; supprimer le dossier vide `src/app/(payload)/admin/`
- Tests : `tests/int/users.int.test.ts`, `vitest.config.ts`, `tests/helpers/payload.ts`

**Interfaces produites :**
- `Users` (auth) : `firstName`, `lastName`, `phone`, `city`, `roles: ('membre'|'admin')[]` (défaut `['membre']`), `adminPermissions: ('articles'|'commandes'|'reclamations'|'reversements'|'categories'|'reglages')[]`, `sellerLabel` (pseudonyme public, ex. « Vendeuse Cotonou-01 »).
- `isAdmin({ req }) => boolean`, `hasPermission(p) => Access`.
- `getTestPayload(): Promise<Payload>` dans `tests/helpers/payload.ts` (base `footoovine_test`, migrée par `tests/helpers/migrate.ts` avant les tests, tables vidées entre les tests).
- **Fait le 7 déc. :** `push: false` (le push de dev voulait supprimer la table PostGIS `spatial_ref_sys`) — chaque changement de schéma passe par `pnpm payload migrate:create <nom>` puis `pnpm payload migrate`. `src/app/layout.tsx` fusionné dans `src/app/(frontend)/layout.tsx` (Payload fournit son propre `<html>` pour `/cms`). CMS en français.

- [ ] **Étape 1 : installer** `pnpm add payload@3.94 @payloadcms/next@3.94 @payloadcms/db-postgres@3.94 @payloadcms/ui@3.94 sharp graphql` et `pnpm add -D vitest dotenv`. Ajouter les scripts `"test": "vitest run"`, `"payload": "payload"`, `"generate:types": "payload generate:types"`.
- [ ] **Étape 2 : test qui échoue** (`users.int.test.ts`) :
  - `un membre ne peut pas lire un autre membre` → `payload.find({ collection:'users', user: membreA, overrideAccess:false })` ne renvoie que `membreA`.
  - `un membre ne peut pas se donner le rôle admin` → `update` de `roles: ['admin']` par lui-même lève `Forbidden`.
  - `un membre ne peut pas entrer dans /cms` → `Users.access.admin({ req: { user: membre } })` vaut `false`.
- [ ] **Étape 3 : lancer** `pnpm test tests/int/users.int.test.ts` → échec (config absente).
- [ ] **Étape 4 : implémenter** `payload.config.ts` (`postgresAdapter({ pool: { connectionString: process.env.DATABASE_URL } })`, `secret: process.env.PAYLOAD_SECRET`, `admin.user: 'users'`, `routes: { admin: '/cms' }`, `typescript.outputFile: 'src/payload-types.ts'`) et `Users.ts`. Les champs `roles` et `adminPermissions` ont `access.update: isAdmin`.
- [ ] **Étape 5 : lancer** les tests → PASS. `pnpm dev`, ouvrir `http://localhost:3004/cms`, créer le premier admin ; vérifier que `http://localhost:3004/admin` affiche toujours l'espace admin du site.
- [ ] **Étape 6 : générer la migration** `pnpm payload migrate:create init` → fichier dans `src/migrations/`.
- [ ] **Étape 7 : vérifier** `pnpm typecheck && pnpm lint && pnpm build` → OK.
- [ ] **Étape 8 : commit** `feat: install Payload 3 with Users and admin access`.

### Tâche 2 : Catégories, médias et réglages

**Fichiers :** créer `src/collections/Categories.ts`, `src/collections/Media.ts`, `src/globals/Settings.ts` ; test `tests/int/settings.int.test.ts`.

**Interfaces produites :**
- `Categories` : `name` (unique), `slug`, `hasSize: boolean`, `order: number`. Lecture publique, écriture `hasPermission('categories')`.
- `Media` (upload, `staticDir: process.env.MEDIA_DIR`) : `alt`, `owner` (user). Formats image uniquement, 8 Mo max. Lecture publique des photos d'articles publiés ; photos de réclamation lisibles par le propriétaire et les admins (`ownOrAdmin`).
- Global `settings` : `commissionRate` (nombre, 0–100, défaut **30**), `deliveryFeeFcfa` (défaut **1000**). Écriture `hasPermission('reglages')`.
- `getSettings(payload): Promise<{ commissionRate: number; deliveryFeeFcfa: number }>`.

- [ ] **Étape 1 : test** : `réglages par défaut` → `{ commissionRate: 30, deliveryFeeFcfa: 1000 }` ; `taux hors 0–100 refusé` → `updateGlobal` avec `130` lève `ValidationError` ; `un membre ne peut pas modifier le taux` → `Forbidden`.
- [ ] **Étape 2 : lancer** → FAIL. **Étape 3 : implémenter.** **Étape 4 : lancer** → PASS.
- [ ] **Étape 5 : migration** `pnpm payload migrate:create categories_media_settings`.
- [ ] **Étape 6 : commit** `feat: add categories, media and commission settings`.

### Tâche 3 : Articles et double validation

**Fichiers :** créer `src/collections/Articles.ts`, `src/access/ownOrAdmin.ts`, `src/hooks/articleWorkflow.ts` ; test `tests/int/articles.int.test.ts`.

**Interfaces produites :**
- `Articles` : `title`, `category` (relation), `priceFcfa` (entier > 0), `condition` (`Neuf`|`Seconde main`), `size?`, `description`, `detailsNote?`, `photos` (relation `media`, `hasMany`, min 1), `seller` (relation user, rempli automatiquement par le hook avec `req.user`, non modifiable), `status: ArticleStatus`, `reviewStage: 'initiale'|'finale'`, `adminFeedback?`, `sold: boolean`, `publishedAt?`.
- Accès : lecture publique **seulement** si `status = 'Publié'` et `sold = false` ; le vendeur lit tous les siens ; admin `articles` lit tout. Le vendeur modifie le sien tant qu'il n'est pas `Publié` ; il ne peut jamais changer `status`, `sold`, `seller` (accès de champ).
- Transitions autorisées (hook `beforeChange`, sinon erreur « Transition non autorisée ») :
  - création → `En attente de validation` / `initiale` (+ notification aux admins `articles`)
  - admin : `initiale` → `Accepté` | `Refusé` | complément demandé (reste `En attente`, `adminFeedback` rempli, notification au vendeur)
  - vendeur : `Accepté` → `En attente de validation` / `finale` (annonce finale envoyée)
  - admin : `finale` → `Publié` (`publishedAt` = maintenant) | `Refusé`
- Chaque changement de statut crée une notification au vendeur (collection `notifications`, tâche 6 ; créer ici la collection minimale si la tâche 6 n'est pas faite — `recipient`, `message`, `link?`, `readAt?`, `kind`).

- [ ] **Étape 1 : tests** :
  - `un vendeur ne peut pas publier lui-même` → update `status:'Publié'` par le vendeur → `Forbidden`.
  - `cycle complet` → création → admin `Accepté` → vendeur envoie la version finale → admin `Publié` ; statut final `Publié`, 3 notifications au vendeur.
  - `refus direct de Publié depuis initiale` → admin passe `initiale` à `Publié` → erreur « Transition non autorisée ».
  - `catalogue public` → un anonyme ne voit que les articles `Publié` non vendus.
  - `un vendeur ne modifie pas l'article d'un autre` → `Forbidden`.
- [ ] **Étape 2 : lancer** → FAIL. **Étape 3 : implémenter.** **Étape 4 : lancer** → PASS.
- [ ] **Étape 5 : migration + commit** `feat: add articles with double validation workflow`.

### Tâche 4 : Règles pures — commission, échéances, reversement

**Fichiers :** créer `src/lib/rules/commission.ts`, `src/lib/rules/returnTimeline.ts`, `src/lib/rules/payoutDecision.ts` ; modifier `src/lib/prototype-data.ts` (remplacer le corps de `calculateCommissionSplit` par un ré-export, même signature, le front ne change pas) ; tests `tests/unit/*.test.ts`.

**Interfaces produites :**
- `calculateCommissionSplit(priceFcfa: number, commissionRatePercent: number): { commissionFcfa; sellerShareFcfa; sellerRatePercent }` (signature actuelle conservée).
- `returnTimeline(firstNoticeAt: Date | null, deliverySentAt: Date, now: Date): { firstNoticeDueAt: Date; nextReminderAt: Date | null; deadlineAt: Date | null; deadlinePassed: boolean }` — `firstNoticeDueAt = sentAt + 6 h` ; `deadlineAt = firstNoticeAt + 48 h` (null tant que la 1re notification n'est pas partie) ; `nextReminderAt` = première échéance `firstNoticeAt + k×4 h` strictement après le dernier rappel, null si délai passé.
- `type BuyerReturnChoice = 'ok' | 'issue' | 'not_received'` (déjà dans `OrderRecord`).
- `decidePayout(o: { buyerReturnChoice?: BuyerReturnChoice; openClaims: number; openAlerts: number; deadlinePassed: boolean; payoutDone: boolean }): 'release' | 'hold' | 'wait'`.

- [ ] **Étape 1 : tests** :
  - commission : `(5000, 30)` → `{1500, 3500, 70}` ; `(500, 30)` → `{150, 350, 70}` ; `(4999, 30)` → commission 1500, vendeur 3499 (arrondi, somme = prix) ; `(5000, 0)` → vendeur 5000.
  - échéances : envoi à 10:00 → 1re notification due 16:00 ; 1re notif. à 16:00 → rappels 20:00, 00:00… ; délai 16:00 + 48 h ; à 16:01 le surlendemain `deadlinePassed = true`.
  - décision : `ok` → `release` ; `issue` → `hold` ; `not_received` → `hold` ; aucune réponse + délai passé + rien en attente → `release` ; aucune réponse + délai passé + 1 réclamation ouverte → `hold` ; aucune réponse + délai non passé → `wait` ; `payoutDone` → `wait` (jamais deux fois).
- [ ] **Étape 2 : lancer** `pnpm test tests/unit` → FAIL. **Étape 3 : implémenter.** **Étape 4 : lancer** → PASS.
- [ ] **Étape 5 : commit** `feat: add pure commission, return timeline and payout rules`.

### Tâche 5 : Commandes, paiement simulé et passage de commande

**Fichiers :** créer `src/collections/Orders.ts`, `src/lib/payment/simulated.ts`, `src/lib/actions/checkout.ts` ; test `tests/int/checkout.int.test.ts`.

**Interfaces produites :**
- `Orders` : `number` (`CMD-AAAA-NNN`), `checkoutId`, `buyer`, `seller`, `article` (relation), `priceFcfa`, `deliveryFeeFcfa`, `commissionRate`, `commissionFcfa`, `sellerShareFcfa` (**figés à la création**), `delivery: { fullName, phone, address, notes? }`, `status: 'Payée'|'Remise au livreur'|'Livrée'|'Annulée'`, `paymentStatus: 'retenu'|'reversé'|'remboursé'`, `deliverySentAt?`, `firstNoticeAt?`, `lastReminderAt?`, `buyerReturnChoice?`, `payoutStatus` (valeurs de `OrderRecord.payoutStatus`). Lecture : acheteur, vendeur (sans `delivery.phone`/`address`), admin `commandes`. Écriture directe : admin seulement.
- `simulated.ts` : `holdPayment(orderId, amountFcfa)`, `releaseToSeller(orderId, amountFcfa)`, `refund(orderId, amountFcfa)` → `{ ok: true; reference: string }`. Commentaire `// shortcut: paiement simulé, remplacer quand le prestataire béninois est choisi`.
- Server Action `placeOrder(input: { articleIds: string[]; delivery: {...} }): Promise<{ ok: true; orders: OrderRecord[] } | { ok: false; error: string }>` : utilisateur connecté requis ; valide nom, téléphone, adresse ; dans **une transaction**, passe chaque article à `sold = true` **seulement s'il est encore `Publié` et non vendu** (UPDATE conditionnel), sinon échec global « Article plus disponible : <titre> » ; crée une commande par vendeur ; appelle `holdPayment` ; notifie acheteur, vendeur(s) et admins `commandes`.

- [ ] **Étape 1 : tests** :
  - `récapitulatif` → article 5 000 → commande `priceFcfa 5000`, `deliveryFeeFcfa 1000`, `commissionFcfa 1500`, `sellerShareFcfa 3500`.
  - `taux figé` → commande créée, puis taux passé à 25 % → la commande garde 1500 / 3500.
  - `achat concurrent` → deux `placeOrder` en parallèle sur le même article → un `ok`, un `ok:false` avec « Article plus disponible ».
  - `deux vendeurs` → panier de 2 articles de vendeurs différents → 2 commandes, même `checkoutId`.
  - `vendeur ne voit pas l'adresse` → lecture par le vendeur : `delivery.address` absent.
  - `anonyme refusé` → sans session → `ok:false`.
- [ ] **Étape 2 : lancer** → FAIL. **Étape 3 : implémenter.** **Étape 4 : lancer** → PASS.
- [ ] **Étape 5 : migration + commit** `feat: add orders, simulated payment and checkout`.

### Tâche 6 : « Livraison envoyée », notifications et tâche planifiée

**Fichiers :** créer (ou compléter) `src/collections/Notifications.ts`, `src/lib/actions/delivery.ts`, `src/jobs/processReturnTimers.ts` ; modifier `src/payload.config.ts` (`jobs.tasks`, `jobs.autoRun: [{ cron: '*/15 * * * *' }]`) ; test `tests/int/returnTimers.int.test.ts`.

**Interfaces produites :**
- `Notifications` : `recipient`, `kind: 'retour_colis'|'rappel_retour'|'article'|'commande'|'reclamation'|'alerte'|'reversement'`, `message`, `link?`, `order?`, `readAt?`. Lecture/màj (`readAt` seulement) par le destinataire.
- `markDeliverySent(orderId): Promise<{ ok } | { ok:false; error }>` : vendeur de la commande uniquement, une seule fois ; `deliverySentAt = now`, `status = 'Remise au livreur'`.
- `processReturnTimers(payload, now = new Date()): Promise<{ notices: number; reminders: number; payouts: number }>` : pour chaque commande avec `deliverySentAt` et sans réponse : envoie la 1re notification si `now ≥ sentAt + 6 h` (pose `firstNoticeAt = now`) ; envoie **au plus un** rappel par passage si `now ≥ nextReminderAt` ; si délai passé, applique `decidePayout` (tâche 7 : `releasePayout`).
- Lectures : `getNotifications(): Promise<{ id; message; link?; createdAt; read: boolean }[]>`, action `markNotificationRead(id)`.

- [ ] **Étape 1 : tests** (avec `now` injecté) :
  - `pas de notification avant 6 h` → envoi 10:00, passage 15:59 → 0 notification.
  - `1re notification à 6 h` → passage 16:00 → 1 notification `retour_colis` à l'acheteur, lien vers la commande.
  - `rappel 4 h` → passages 16:00 puis 20:00 → 1 notification + 1 rappel.
  - `rattrapage` → passages 16:00 puis 04:00 le lendemain (12 h plus tard) → **un seul** rappel.
  - `plus de rappel après réponse` → réponse `ok` puis passage → 0 rappel.
  - `markDeliverySent par un autre utilisateur` → `ok:false`.
- [ ] **Étape 2 : lancer** → FAIL. **Étape 3 : implémenter.** **Étape 4 : lancer** → PASS.
- [ ] **Étape 5 : migration + commit** `feat: add delivery sent, notifications and return timers job`.

### Tâche 7 : Réponse de l'acheteur, réclamations, alertes et reversements

**Fichiers :** créer `src/collections/Claims.ts`, `src/collections/Payouts.ts`, `src/lib/actions/buyerReturn.ts`, `src/lib/payouts.ts` ; test `tests/int/payouts.int.test.ts`.

**Interfaces produites :**
- `Claims` : `order`, `buyer`, `type: 'reclamation'|'non_reception'`, `motif?` (un de `CLAIM_MOTIFS`), `description`, `photos` (media, `hasMany`), `status: 'ouverte'|'résolue_reversement'|'résolue_remboursement'`, `adminNote?`. Lecture : acheteur, admin `reclamations`.
- `Payouts` : `order` (**unique** — garantit un seul reversement), `seller`, `amountFcfa`, `reference`, `trigger: 'acheteur'|'automatique'|'admin'`.
- `respondToDelivery(orderId, choice: BuyerReturnChoice): Promise<{ ok } | { ok:false; error }>` : acheteur de la commande uniquement ; refusé si une réponse existe déjà ou si un reversement existe (« Le délai de retour est terminé ») ; `ok` → `releasePayout` ; `not_received` → claim `non_reception` + notification `alerte` aux admins + `payoutStatus 'Suspendu (non-réception)'` ; `issue` → renvoie au formulaire.
- `submitClaim(input: { orderId; motif; description; photoIds: string[] })` : acheteur uniquement, motif dans `CLAIM_MOTIFS`, description non vide ; pose `buyerReturnChoice 'issue'`, `payoutStatus 'Suspendu (réclamation)'`, notifie les admins.
- `releasePayout(payload, orderId, trigger): Promise<'released' | 'already_done' | 'held'>` : relit la commande, appelle `decidePayout`, crée le `Payout` (la contrainte unique bloque un double paiement), appelle `releaseToSeller(sellerShareFcfa)`, `payoutStatus 'Reversement déclenché'`, notifie le vendeur.
- Admin : résoudre une claim → `releasePayout(..., 'admin')` ou `refund` du montant payé + statut `Annulée`.

- [ ] **Étape 1 : tests** :
  - `réponse ok → reversement immédiat` → 1 `Payout` de 3 500 pour un article à 5 000.
  - `réclamation bloque le reversement automatique` → claim ouverte, `processReturnTimers` à +49 h → 0 payout, statut `Suspendu (réclamation)`.
  - `non-réception` → alerte admin créée, payout suspendu.
  - `48 h sans réponse` → payout `automatique`.
  - `réponse après reversement automatique` → `ok:false`, toujours 1 seul payout.
  - `double clic` → deux `respondToDelivery('ok')` en parallèle → 1 seul payout.
  - `réclamation d'un tiers` → `submitClaim` sur la commande d'un autre → `ok:false`.
  - `motif inconnu` → `ok:false`.
- [ ] **Étape 2 : lancer** → FAIL. **Étape 3 : implémenter.** **Étape 4 : lancer** → PASS.
- [ ] **Étape 5 : migration + commit** `feat: add buyer return, claims, alerts and payouts`.

### Tâche 8 : Article indisponible → annulation et remboursement

**Fichiers :** créer `src/lib/actions/adminOrders.ts` ; test `tests/int/cancel.int.test.ts`.

**Interfaces produites :** `cancelUnavailableOrder(orderId): Promise<{ ok } | { ok:false; error }>` : admin `commandes` uniquement, refusé si reversement déjà fait ; `status 'Annulée'`, `refund(priceFcfa + deliveryFeeFcfa)` (remboursement **intégral**), `paymentStatus 'remboursé'`, notification à l'acheteur et au vendeur.

- [ ] **Étape 1 : tests** : `remboursement intégral` → 5 000 + 1 000 = 6 000 remboursés ; `membre refusé` → `ok:false` ; `après reversement` → `ok:false`.
- [ ] **Étape 2 : lancer** → FAIL. **Étape 3 : implémenter.** **Étape 4 : lancer** → PASS. **Étape 5 : commit** `feat: cancel and refund unavailable orders`.

### Tâche 9 : Signalement d'un vendeur

**Fichiers :** créer `src/collections/SellerReports.ts`, `src/lib/actions/reportSeller.ts` ; test `tests/int/reports.int.test.ts`.

**Interfaces produites :** `SellerReports` : `article`, `seller`, `reporter`, `reason`, `details?`, `status: 'ouvert'|'traité'`. Lecture admin seulement. `reportSeller({ articleId, reason, details? })` : connecté requis, raison non vide, un seul signalement ouvert par (signaleur, article) ; notifie les admins.

- [ ] **Étapes 1–4 :** tests `signalement enregistré et visible par l'admin seulement`, `doublon refusé`, `anonyme refusé` → FAIL → implémenter → PASS.
- [ ] **Étape 5 : commit** `feat: add seller reports`.

### Tâche 10 : Fonctions serveur pour le front (branchement)

**Fichiers :** créer `src/lib/data/{catalog,seller,buyer,admin}.ts`, `src/lib/actions/{auth,seller}.ts`, `src/lib/payload.ts` (`getPayloadClient()` + `getCurrentUser()` via `payload.auth({ headers })`) ; test `tests/int/data.int.test.ts`.

**Interfaces produites (types de `prototype-data.ts`, inchangés) :**
- `getCatalogArticles(filters: { query?; category?; condition?: 'Tout'|ArticleCondition; size?; minPrice?; maxPrice?; sort?: 'prix_asc'|'prix_desc'|'recents' }): Promise<CatalogArticle[]>` — recherche insensible à la casse sur le titre et la description ; `createdAtOrder` dérivé de `publishedAt`.
- `getArticle(id): Promise<CatalogArticle | null>` (null si non publié).
- `getCategories(): Promise<{ name: string; hasSize: boolean }[]>`.
- `getMySubmissions(): Promise<SellerSubmission[]>`, `getMySales(): Promise<OrderRecord[]>`, `getMyEarnings(): Promise<{ pendingFcfa; paidFcfa; payouts: { amountFcfa; date }[] }>`.
- `getMyOrders(): Promise<OrderRecord[]>`, `getMyClaims()`.
- Actions : `register({ firstName, lastName, email, phone, password })`, `login({ email, password })`, `logout()` (cookie `payload-token` httpOnly), `submitArticle(formData)`, `submitFinalListing(id, formData)`.
- Opération sensible (CDC §9) : `updatePayoutDetails({ mobileMoneyNumber, currentPassword })` — champ `payoutMobileMoney` ajouté à `Users` (lisible par son propriétaire et l'admin `reversements` seulement) ; mot de passe actuel revérifié avant modification. Test : `mauvais mot de passe → ok:false, numéro inchangé`.
- Remarque : `OrderRecord.deliverySentHoursAgo` est calculé à la lecture ; `CategoryName` devient `string` côté données (catégories modifiables par l'admin) — prévenir Gemini, seul changement de type.

- Espace admin du site (`/admin`), types `SellerSubmission` et `OrderRecord` réutilisés ; chaque fonction vérifie la permission correspondante côté serveur (jamais seulement dans l'interface) :
  - `requireAdmin(permission?): Promise<User>` dans `src/lib/payload.ts` — à appeler en tête de `src/app/(frontend)/admin/page.tsx` (Gemini) : non connecté → redirection vers la connexion, membre → 404.
  - Lectures (`src/lib/data/admin.ts`) : `getPendingSubmissions()`, `getAdminOrders(filter?: 'toutes'|'a_remettre'|'en_livraison'|'suspendues')`, `getOpenClaims()`, `getSellerReports()`, `getAdminFinance(): Promise<{ salesFcfa; commissionsFcfa; refundsFcfa; toPayFcfa; paidFcfa }>`, `getCategories()`, `getSettings()`.
  - Actions (`src/lib/actions/admin.ts`) : `reviewSubmission(id, decision: 'accepter'|'refuser'|'complement'|'publier', feedback?)`, `resolveClaim(id, outcome: 'reversement'|'remboursement', note?)`, `cancelUnavailableOrder` (tâche 8), `upsertCategory({ id?, name, hasSize })`, `updateSettings({ commissionRate?, deliveryFeeFcfa? })`, `markReportHandled(id)`.
- [ ] **Étape 1 : tests** : un membre qui appelle `reviewSubmission` ou `updateSettings` → `ok:false` ; un admin avec la seule permission `articles` → `updateSettings` refusé ; `getAdminFinance` après le seed → commissions = 30 % des ventes ; filtres (`Neuf`, prix 4 000–6 000, tri prix ↑) sur les données de seed ; `getMySubmissions` ne renvoie que les miens ; `getArticle` d'un article non publié → `null` ; `login` avec mauvais mot de passe → `ok:false` sans dire si l'e-mail existe.
- [ ] **Étape 2 : lancer** → FAIL. **Étape 3 : implémenter.** **Étape 4 : lancer** → PASS.
- [ ] **Étape 5 : commit** `feat: add server data functions and auth actions for the front`.
- [ ] **Étape 6 :** prévenir Gemini (liste des fonctions ci-dessus) pour remplacer les imports de `FootoovineContext`.

### Tâche 11 : Données de démonstration

**Fichiers :** créer `seed/index.ts` ; script `"seed": "tsx seed/index.ts"` (`pnpm add -D tsx`).

**Contenu :** 1 admin (identifiants lus dans `.env` : `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`, ajoutés à `.env.example`), les 7 catégories de `CATEGORIES`, 4 vendeurs fictifs (libellés de `INITIAL_ARTICLES`), les **6 articles** publiés avec leurs photos `public/images/articles/*`, les 3 soumissions et 2 commandes du prototype. Idempotent : relancer ne duplique rien (recherche par titre / numéro).

- [ ] **Étape 1 :** `pnpm seed` deux fois → toujours 6 articles publiés (vérifier dans `/admin` et `/cms`).
- [ ] **Étape 2 : commit** `feat: add demo seed`.

### Tâche 12 : Parcours e2e et CI

**Fichiers :** créer `playwright.config.ts`, `tests/e2e/achat.spec.ts`, `.github/workflows/ci.yml` ; `pnpm add -D @playwright/test`.

- [ ] **Étape 1 : e2e** (après le branchement de Gemini) `achat.spec.ts` : inscription → catalogue → filtre « Neuf » → fiche → panier → infos de livraison → récapitulatif (prix + 1 000 FCFA + total) → paiement simulé → commande visible dans « Mes commandes en cours ».
- [ ] **Étape 2 : CI** : service Postgres 17, `pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, `pnpm exec playwright test` (secrets factices générés dans le job).
- [ ] **Étape 3 :** pousser une branche, vérifier que la CI est verte.
- [ ] **Étape 4 : commit** `ci: add lint, tests, build and e2e workflow`.

---

## Hors périmètre (volontairement non fait)

- Vrai prestataire de paiement et conservation des fonds : attente de la décision de la propriétaire.
- Intégration avec un livreur, lien de suivi coursier : non demandé par le CDC.
- E-mails / SMS de rappel, durée de conservation des données (RGPD / loi béninoise) : à préciser avec la propriétaire.
- Interface (écrans, charte `Design.md`) : part de Gemini.
