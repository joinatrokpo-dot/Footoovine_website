# Modules confiés à Claude (8 décembre 2026)

Claude s'occupe **du serveur de chaque module** de `docs/ARCHITECTURE.md` : données, règles métier, droits, tests, seed, CI et mise en production. Gemini s'occupe du front (voir `docs/module_gemini.md`).

Fichiers : `package.json`, `src/collections/**`, `src/globals/**`, `src/access/**`, `src/hooks/**`, `src/jobs/**`, `src/lib/**` (sauf les composants), `src/app/(payload)/**`, `src/migrations/**`, `seed/**`, `tests/**`, `.github/workflows/**`, plus le `Dockerfile` à venir.

## Règles que Claude respecte

- Les dépendances vont toujours dans le même sens :
  - `lib/rules` : fonctions pures ;
  - puis `lib/<domaine>` : fonctions `…As(payload, user, …)` testées ;
  - puis `lib/actions` et `lib/data` : enveloppes qui lisent la session.
- Toute écriture faite au nom d'un utilisateur passe `user` + `overrideAccess: false`.
- Les opérations d'argent sont faites dans une transaction, avec une mise à jour conditionnelle ou un index unique.
- Un changement de schéma s'accompagne d'une migration. Un changement de type retourné au front est signalé à Gemini et noté dans `docs/BRANCHEMENT.md`.
- Chaque module a ses tests (`tests/unit`, `tests/int/<module>.int.test.ts`). La CI (lint, typecheck, tests, build) doit passer avant chaque push.
- Claude ne touche jamais `src/components/**`, `src/app/(frontend)/**` ni `public/**`.

---

## État par module (côté serveur)

| Module | Fait | Tests | Reste à faire |
|---|---|---|---|
| **M0 Socle** | Payload 3 sur Postgres, `/cms`, `lib/payload.ts` (session, `requireAdmin`), `withTransaction`, migrations, CI | — | — |
| **M1 Comptes** | `Users` (compte unique, rôles et permissions admin, Mobile Money), inscription, connexion, déconnexion, `updatePayoutDetails` | `users`, `data` | export et suppression des données (lot 7) |
| **M2 Catalogue** | `Categories`, `Articles` publiés, `getCatalogArticles` (filtres, tri, recherche), `getArticle`, `getCategories` ; coups de cœur (`Favorites`, `toggleFavorite`, `getMyFavorites`, `getMyFavoriteIds`, membres connectés seulement) | `categories`, `data` | pagination au-delà de 200 articles |
| **M3 Soumission** | statuts et double validation (`hooks/articleWorkflow`), `submitArticle`, `submitFinalListing`, `reviewSubmission`, `Media` (8 photos, 10 Mo) | `articles`, `media` | — |
| **M4 Commande** | `Orders` (montants figés), `placeOrder`, commission (30 % par défaut), frais de livraison dans `Settings` | `checkout`, `settings`, `unit/rules` | paiement réel (lot 5) |
| **M5 Livraison** | `markDeliverySent`, tâche `processReturnTimers` (notification à +6 h, rappels toutes les 4 h, délai de 48 h) | `returnTimers`, `unit/rules` | prestataires de livraison (lot 6) |
| **M6 Réclamations et reversements** | `Claims`, `Payouts` (un seul par commande), les 3 réponses de l'acheteur, réclamation, arbitrage par l'admin, reversement automatique à 48 h, annulation avec remboursement | `payouts`, `cancel` | — |
| **M7 Notifications** | `Notifications`, `notifyUser`, `getNotifications`, `markNotificationRead` ; à chaque connexion, `hooks/notifyLogin` poste au webhook n8n `N8N_LOGIN_WEBHOOK_URL` (protégé par l’en-tête secret `N8N_WEBHOOK_SECRET` ; workflows et secret installés par `./tools/n8n/import.sh` ; e-mail à rédiger dans `tools/n8n/footoovine-login.json`) | dans les autres tests | envoi par e-mail ou SMS (lot 8) |
| **M8 Administration** | `lib/data/admin.ts` (soumissions, commandes, réclamations, signalements, finance, réglages), `lib/admin.ts`, `actions/admin.ts` | `data` | — |
| **M9 Confiance** | `SellerReports`, `reportSeller`, `markReportHandled` | `reports` | durée de conservation des données (lot 7) |
| **M10 Contenus** | rien côté serveur pour l'instant | — | une collection `Pages` si la propriétaire veut modifier les textes |

Au 8 décembre : 84 tests passent, la CI est verte, la branche `feat/payload-setup` est poussée. Les données de démonstration se créent avec `pnpm seed`.

---

## Prochaines tâches de Claude, dans l'ordre

1. **Soutien au branchement (lot 2)** : répondre aux demandes de Gemini. Deux petites corrections déjà repérées :
   - déplacer `getSettings()` de `lib/data/admin` vers `lib/data/settings`, parce que cette lecture est publique ;
   - ajouter une action `uploadClaimPhoto(formData)`, si l'envoi direct sur `POST /api/media` gêne Gemini.
2. **Parcours de bout en bout (lot 3)**, dès que M2, M4 et M5 sont branchés :
   - test Playwright couvrant le parcours complet : catalogue → panier → commande → « Livraison envoyée » → « Tout est conforme » → reversement ;
   - ajout de ce test à la CI.
3. **Mise en production (lot 4)** :
   - ~~`Dockerfile`~~ fait : image standalone (`docker compose --profile prod up -d --build`), migrations appliquées au démarrage, seed via `docker compose --profile tools run --rm tools`, sauvegarde `scripts/backup.sh` ;
   - ~~photos privées avant publication~~ fait (champ `public` tenu par les hooks des articles) ;
   - ~~e-mails SMTP~~ fait : SMTP en production, aperçu dans n8n en développement (`N8N_EMAIL_WEBHOOK_URL`), « mot de passe oublié » côté serveur ; écrans à faire par Gemini ;
   - ~~sauvegardes~~ fait : `./tools/backup-cron.sh install` programme `scripts/backup.sh` chaque nuit à 3 h (base + médias, 14 jours) ; `./scripts/restore.sh --check` vérifie la dernière dans une base jetable, `./scripts/restore.sh AAAA-MM-JJ` restaure (avec confirmation). Reste : copier `backups/` hors du serveur ;
   - ~~`robots` et `sitemap`~~ fait (`src/app/robots.ts`, `src/app/sitemap.ts`, générés à chaque requête ; indexation seulement si `ROBOTS_ALLOW_INDEXING=true`) ;
   - ~~Cloudflare Turnstile~~ fait côté serveur (`lib/turnstile.ts`, vérifié dans `register` et `submitClaim`) ; widget à poser par Gemini.
4. **Paiement réel (lot 5)**, une fois le prestataire choisi par la propriétaire :
   - adaptateur avec la même signature que `lib/payment/simulated.ts` ;
   - webhooks ;
   - appels au prestataire **après** la validation de la transaction, avec une clé d'idempotence par reversement ou par commande.
5. **Conformité (lot 7)** : durée de conservation, export et suppression du compte, journal des actions de l'équipe.

## Raccourcis connus (à reprendre au bon moment)

| Où | Limite | Quand corriger |
|---|---|---|
| `lib/data/catalog.ts` | 200 articles au plus par requête | dès qu'il y a plus de 200 articles : pagination |
| `lib/payment/simulated.ts`, `payouts.ts`, `buyerReturn.ts`, `cancel.ts` | paiement simulé, appelé dans la transaction | lot 5 |
| `lib/account.ts` | le mot de passe actuel est vérifié par une connexion (un échec compte comme une tentative ratée) | si Payload ajoute une fonction de vérification |
| `lib/orders/delivery.ts` | « Livraison envoyée » : la vérification puis l'écriture ne sont pas atomiques (sans conséquence aujourd'hui) | si l'action déclenche un jour un paiement |
| Infrastructure | PostGIS est installé, mais rien ne l'utilise | à garder ou retirer à la mise en production |

## Décisions attendues de la propriétaire

- **Prestataire de paiement** : il doit gérer Mobile Money au Bénin, la conservation des fonds, les reversements différés et les remboursements.
- **Logo et vraies photos.**
- **Choix par défaut à confirmer** :
  - une commande par vendeur ;
  - rappels affichés seulement dans la cloche ;
  - signalements traités par la permission « articles ».
- **Durée de conservation des données.**
