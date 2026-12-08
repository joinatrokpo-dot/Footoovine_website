# Footoovine — architecture modulaire et stack (8 décembre 2026)

Référence : `Cahier_des_charges_Footoovine_version_corrigee.pdf` (CDC). Les numéros « §n » renvoient à ses sections.

Le CDC est **fonctionnel** : il n'impose aucune technologie (§2 et §9 : « l'organisation technique […] sera définie par la développeuse »). La stack ci-dessous est donc celle qui est en place dans le projet. Chaque brique est reliée au besoin du CDC qui la justifie.

---

## 1. Découpage en modules

Chaque module correspond à une partie du CDC. Il possède ses données (collections), ses règles et ses écrans, et dépend seulement des modules placés au-dessus de lui dans la liste.

| # | Module | CDC | Données (Payload) | Logique serveur | Écrans (front) | État |
|---|---|---|---|---|---|---|
| M0 | **Socle** : config, base, CI | — | `payload.config.ts`, `migrations/` | `lib/payload.ts`, `lib/transaction.ts` | layout, en-tête, pied de page | fait |
| M1 | **Comptes et permissions** | §3, §9 | `Users` (rôles, permissions admin, Mobile Money) | `access/isAdmin.ts`, `lib/account.ts`, `actions/auth.ts` | connexion, inscription, « Mon compte » | serveur fait ; écrans à faire |
| M2 | **Catalogue** | §4 | `Categories`, `Articles` (lecture), `Media` | `lib/data/catalog.ts` | accueil, `/catalogue`, `/article/[id]`, filtres, tri, recherche | serveur fait ; branchement à faire |
| M3 | **Soumission et modération** | §5, §10 | `Articles` (statuts, double validation) | `hooks/articleWorkflow.ts`, `lib/seller.ts`, `lib/admin.ts` | « Proposer un article », « Mes articles », « Politique de vente », validation admin | serveur fait ; écrans à faire |
| M4 | **Commande et paiement** | §6, §7 | `Orders` (montants figés), `Settings` (commission, frais) | `lib/orders/placeOrder.ts`, `lib/rules/commission.ts`, `lib/payment/*` | panier, infos de livraison, récapitulatif, paiement | serveur fait (paiement **simulé**) |
| M5 | **Livraison et retour acheteur** | §7, §8 | `Orders` (dates d'envoi, notifications) | `lib/orders/delivery.ts`, `jobs/processReturnTimers.ts`, `lib/rules/returnTimeline.ts` | « Livraison envoyée », suivi, les 3 réponses | serveur fait |
| M6 | **Réclamations et reversements** | §7 | `Claims`, `Payouts` (un seul par commande) | `lib/orders/buyerReturn.ts`, `lib/payouts.ts`, `lib/orders/cancel.ts`, `lib/rules/payoutDecision.ts` | formulaire de réclamation, « Mes revenus », traitement admin | serveur fait |
| M7 | **Notifications** (transverse) | §7, §9 | `Notifications` | `lib/notify.ts`, `lib/data/notifications.ts` | cloche, liste | serveur fait ; cloche à brancher |
| M8 | **Administration** | §9 | (toutes, avec permissions) | `lib/data/admin.ts`, `actions/admin.ts` | `/admin` (site), `/cms` (Payload) | serveur fait ; `/admin` à brancher |
| M9 | **Confiance et conformité** | §9 | `SellerReports` | `lib/reports.ts` | bouton « Signaler », liste admin | signalement fait ; durée de conservation des données **à définir** |
| M10 | **Contenus éditoriaux** | §2, §10 | — (textes dans le code, ou une collection `Pages` plus tard) | — | présentation, fonctionnement, politique de vente, contact, réseaux sociaux | front |

### Dépendances entre modules

```
M0 Socle
 └─ M1 Comptes ─┬─ M2 Catalogue ── M3 Soumission
                ├─ M7 Notifications (utilisé par M3 à M9)
                └─ M4 Commande ── M5 Livraison ── M6 Réclamations et reversements
M8 Administration : lit et pilote M2 à M9.  M9 Confiance : M2 + M1.  M10 Contenus : indépendant.
```

---

## 2. Règles pour rester modulaire

1. **Sens des dépendances, toujours le même** : `lib/rules` (fonctions pures, sans base) → `lib/<domaine>` (logique `…As(payload, user, …)`, testable) → `lib/actions` et `lib/data` (enveloppes de session, minces) → composants. Un composant n'appelle jamais Payload directement.
2. **Accès vérifiés côté serveur.** Les droits sont dans les `access` des collections et dans `userHasPermission`, jamais seulement dans l'interface. Toute écriture faite au nom d'un utilisateur passe `user` + `overrideAccess: false`.
3. **Prestataires externes derrière un adaptateur.** `lib/payment/simulated.ts` expose `holdPayment`, `releaseToSeller` et `refund`. Le vrai prestataire implémentera la même signature, et aucun appelant ne changera. Même principe à venir pour la livraison (M5) et l'envoi d'e-mails ou de SMS (M7).
4. **Opérations d'argent atomiques et idempotentes** : transaction (`withTransaction`) + mise à jour conditionnelle (`UPDATE … WHERE … RETURNING`) ou index unique (`Payouts.order`). Tout nouveau flux d'argent suit ce modèle.
5. **Un changement de schéma = une migration** (`pnpm payload migrate:create <nom>`), committée avec le code. Jamais de `push` automatique en production.
6. **Un module = ses tests** : `tests/unit` pour `lib/rules`, `tests/int/<module>.int.test.ts` sur la base `footoovine_test`. La CI bloque tout ce qui casse.
7. **Contrat front ↔ back** : les types de `lib/prototype-data.ts` et la liste de `docs/BRANCHEMENT.md`. Un changement de type est signalé à l'autre partie.
8. **Nouvelle catégorie, nouveau réglage** : ce sont des données (collections `Categories`, global `Settings`), pas du code (§4, §5).

### Pour tenir la charge dans la durée

| Sujet | Aujourd'hui | Quand passer à l'étape suivante |
|---|---|---|
| Catalogue | 200 articles au plus par requête (raccourci) | dès qu'il y a plus de 200 articles : pagination dans `getCatalogArticles` + défilement côté front |
| Recherche | `like` sur le titre et la description | plusieurs milliers d'articles : index trigramme Postgres (`pg_trgm`) |
| Photos | disque local (`MEDIA_DIR`) | plusieurs serveurs ou sauvegardes : stockage objet (`@payloadcms/storage-s3`) + CDN |
| Tâches planifiées | `jobs.autoRun` dans le processus web, toutes les 15 min | plusieurs instances : un seul processus dédié `payload jobs:run` |
| Notifications | sur le site uniquement (§7) | e-mail ou SMS : adaptateur d'envoi branché sur `lib/notify.ts` |
| Paiement | simulé | prestataire choisi (§9) : adaptateur réel + webhooks + rapprochement |

---

## 3. Phasage (lots)

| Lot | Contenu | Modules | État |
|---|---|---|---|
| **1. Fondations serveur** | données, règles, droits, tests, seed, CI | M0 à M9 côté serveur | **terminé** |
| **2. Branchement du front** | vraies routes, connexion et inscription, catalogue branché, espaces acheteur, vendeur et admin, cloche, réclamation | M1 à M10 côté front | à faire (Gemini) |
| **3. Parcours de bout en bout** | tests Playwright : achat, livraison → « tout est bon » → reversement, non-réception → remboursement par l'admin ; dans la CI | M2, M4, M5, M6, M8 | **terminé** |
| **4. Mise en production** | ~~`Dockerfile`~~ (fait : image standalone, migrations au démarrage, `scripts/backup.sh`), ~~e-mails SMTP~~, ~~sauvegardes programmées~~, ~~`robots` / `sitemap`~~, ~~Turnstile~~ (faits), domaine | M0 | en cours |
| **5. Paiement réel** | adaptateur du prestataire, fonds conservés, reversements différés, remboursements | M4, M6 | dépend du prestataire (§9) |
| **6. Livraison** | coordination avec les prestataires béninois, instructions au vendeur | M5 | à définir avec la propriétaire (§8) |
| **7. Conformité** | durée de conservation, export et suppression des données, mentions légales | M1, M9 | à définir (§9) |
| **8. Évolutions** | nouvelles catégories, e-mail ou SMS, ~~favoris~~ (fait : coups de cœur), avis… | — | selon les besoins |

---

## 4. Catalogue de la stack

### Front

| Brique | Version | Rôle | Besoin du CDC |
|---|---|---|---|
| Next.js (App Router, Server Components, Server Actions) | 16.5 | routes, rendu serveur, actions de formulaire | toutes les pages du §2 ; données privées jamais exposées au navigateur (§9) |
| React | 19.3 | composants d'interface | — |
| TypeScript | 5.9 | typage partagé avec le serveur (`payload-types.ts`) | contrat front ↔ back |
| Tailwind CSS | 4.3 | styles, palette de `Design.md` | interface « douce, épurée » (§2, §11) |
| `next/font` : Plus Jakarta Sans | — | typographie | identité visuelle (§2) |
| `next/image` + sharp | 0.35 | photos optimisées | photos fidèles aux articles (§4, §5) |
| lucide-react | 1.88 | icônes (cloche, panier…) | cloche de notifications (§7) |

### Back

| Brique | Version | Rôle | Besoin du CDC |
|---|---|---|---|
| Payload CMS | 3.94 | collections, authentification, droits, hooks, back-office `/cms`, tâches planifiées | comptes (§3), modération (§5), permissions admin (§9), rappels 6 h / 4 h / 48 h (§7) |
| `@payloadcms/db-postgres` (Drizzle) | 3.94 | accès Postgres, migrations, transactions | commandes et reversements fiables (§6, §7) |
| PostgreSQL + PostGIS | 17 / 3.5 (Docker) | base de données | — (PostGIS est en place pour d'éventuelles fonctions de proximité, rien ne l'utilise encore) |
| `@payloadcms/next`, `@payloadcms/ui` | 3.94 | intégration de Payload dans Next (`/cms`, `/api`) | espace d'administration (§9) |
| GraphQL | 16 | API générée par Payload | — (non utilisée par le front) |
| Paiement | **simulé** (`lib/payment/simulated.ts`) | réserver, reverser, rembourser | §7 et §9 : prestataire **à choisir**, à vérifier avec un opérateur au Bénin |

### Outils

| Outil | Version | Rôle |
|---|---|---|
| pnpm | 12.26 | dépendances |
| Node.js | ≥ 22 (CI : 24) | exécution |
| Vitest | 4.1 | tests unitaires et d'intégration (base `footoovine_test`) |
| ESLint, Prettier | 9.39 / 3 | qualité et format du code |
| GitHub Actions | — | CI : lint, typecheck, tests, build à chaque push |
| Docker Compose | — | Postgres en développement ; profil `prod` (Dockerfile à écrire) |
| Playwright | prévu | test de bout en bout (lot 3) |

### Décisions encore ouvertes

| Sujet | CDC | Options à étudier |
|---|---|---|
| Prestataire de paiement | §7, §9 | un opérateur agréé au Bénin qui gère Mobile Money, la conservation des fonds, les reversements différés et les remboursements |
| Livraison | §8 | prestataires locaux ; d'abord une coordination manuelle par l'équipe (pas de lien de suivi demandé) |
| E-mails transactionnels | — | SMTP (variables déjà dans `.env.example`) + adaptateur e-mail de Payload |
| Anti-spam des formulaires | — | Cloudflare Turnstile (variables déjà prévues) |
| Hébergement | — | serveur unique Docker (prévu) ou plateforme gérée |
| Conservation des données | §9 | durées à fixer avec la propriétaire |
