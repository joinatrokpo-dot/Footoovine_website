# Répartition des tâches — Claude / Gemini (7 décembre 2026)

## État actuel (inspection du 7 déc.)
- Next 16.5 + Tailwind 4 tournent sur http://localhost:3004 ; `tsc` et `eslint` passent.
- Tout est **une seule page** (`PrototypeShell`) avec 3 onglets (Acheteur / Vendeur / Admin) et des **données factices** (`src/lib/prototype-data.ts`, état React). Rien n'est enregistré.
- Payload CMS n'est pas installé, alors que l'arborescence (`src/collections`, `src/app/(payload)`) et `docker-compose.yml` (Postgres) le prévoient.
- Aucun test. Logo absent (`public/brand/` vide), `favicon.ico` en 404.
- Avertissements console : `next/image` en `fill` dans un parent sans `position: relative` (cartes du catalogue) ; image LCP sans `loading="eager"`.
- Mobile 390 px : la barre d'onglets défile horizontalement avec une barre de défilement visible.

## Règle de partage
Chacun ne touche **que ses fichiers**. Le contrat entre nous, ce sont les types de `src/lib/prototype-data.ts` : Claude fournit des fonctions serveur qui renvoient ces mêmes types. Gemini garde ses composants, et seul l'import change au moment du branchement.

## Gemini — interface (front)
Fichiers : `src/components/**`, `src/app/(frontend)/**` (pages et styles), `public/**`.
1. Corriger les avertissements : parents `relative` pour les images `fill`, `loading="eager"` sur la première image, favicon et logo (dès que les fichiers `IMG_607753/607754.jpg` sont fournis).
2. Mobile : remplacer la barre d'onglets qui défile par une navigation adaptée au téléphone.
3. Découper la page unique en vraies routes : `/`, `/catalogue`, `/article/[id]`, `/panier`, `/compte/acheteur/...`, `/compte/vendeur/...` (avec la rubrique « Politique de vente »), `/contact`. L'espace admin reste sur `/admin` (conservé, il sera branché sur les fonctions admin de Claude et réservé aux comptes admin) ; l'interface technique de Payload est sur `/cms`.
4. Catalogue : panneau de filtres conforme au cahier (catégorie, état Tout/Neuf/Seconde main, taille, prix min/max, bouton « Appliquer »), tri (prix ↑, prix ↓, plus récents), recherche « Rechercher un article… ».
5. Pages de connexion et d'inscription (écrans seulement, branchées sur l'auth de Claude).
6. Écrans de la cloche de notifications et du formulaire de réclamation (motifs, description, plusieurs photos).

## Claude — données, règles métier, sécurité, tests
Fichiers : `package.json` (dépendances), `src/collections/**`, `src/globals/**`, `src/access/**`, `src/hooks/**`, `src/jobs/**`, `src/lib/` (hors composants), `src/app/(payload)/**`, `src/migrations/**`, `seed/**`, `tests/**`, `.github/workflows/**`.
1. Installer Payload 3 (adaptateur Postgres), interface technique sur `/cms` ; `/admin` reste l'espace admin du site.
2. Collections : Users (compte unique acheteur et vendeur, rôles admin avec permissions), Categories (modifiables par l'admin), Articles (statuts : en attente / accepté / refusé / publié, double validation, photos), Orders, Claims, Notifications, Payouts ; réglage global `commissionRate` (20 % par défaut depuis le 21 décembre 2026).
3. Règles d'accès : chacun ne lit et ne modifie que ses propres données ; commandes, coordonnées et montants réservés aux personnes autorisées.
4. Règles métier : calcul commission/part vendeur (hors frais de livraison) ; « Livraison envoyée » → notification à +6 h, rappels toutes les 4 h, délai de 48 h ; les 3 réponses de l'acheteur → reversement immédiat, réclamation ou alerte (reversement suspendu) ; reversement automatique à 48 h s'il n'y a rien en attente ; article indisponible → annulation et remboursement.
5. Fonctions serveur qui renvoient les types de `prototype-data.ts`, puis données de démonstration (`seed/`) avec les 6 articles actuels.
6. Tests unitaires (commission, échéances 6 h/4 h/48 h, règles d'accès), tests e2e du parcours d'achat, et CI GitHub.

## Décisions en attente (la propriétaire du projet)
- Prestataire de paiement (fonds conservés jusqu'au retour de l'acheteur : à confirmer avec le prestataire). D'ici là, le paiement reste simulé.
- Fichiers du logo et vraies photos.

## Ordre de passage
Claude 1 → 2 pendant que Gemini fait 1 → 2 → 3 (aucun conflit de fichiers). On se synchronise ensuite sur le branchement (Claude 5 ↔ Gemini 3–4).
