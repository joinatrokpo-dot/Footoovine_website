# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

Mobile-first: most buyers and sellers use a phone. The admin space is used on a computer.

## Users

- **Acheteuses et acheteurs** au Bénin (Cotonou, Calavi, Porto-Novo, Parakou…) qui chinent des vêtements et accessoires de seconde main ou neufs, surtout sur téléphone, souvent entre deux occupations.
- **Vendeuses et vendeurs** : des particuliers qui vident leur dressing. Un seul compte sert à acheter et à vendre. Ils proposent un article, attendent la validation, remettent le colis au coursier et attendent leur reversement en Mobile Money.
- **L'équipe Footoovine** (admins avec permissions : articles, commandes, réclamations, reversements, réglages, comptes) qui modère les annonces, suit les livraisons, tranche les réclamations et règle la commission.

## Product Purpose

Footoovine est un vide-dressing en ligne pour le Bénin : on y revend et on y achète des vêtements et accessoires entre particuliers. La plateforme sert d'intermédiaire de confiance. Elle encaisse le paiement, le garde jusqu'au retour de l'acheteur, puis reverse au vendeur sa part, soit le prix moins la commission (30 % par défaut, hors frais de livraison).

Le succès, c'est qu'un article passe de « proposé » à « vendu et reversé » sans litige, et qu'acheteurs comme vendeurs reviennent.

## Positioning

Une marque locale et chaleureuse, avec la rigueur d'une appli bancaire pour l'argent. Chaque annonce passe une **double validation** par l'équipe (proposition, puis annonce finale), et le paiement est **retenu jusqu'à ce que l'acheteur confirme** avoir reçu un colis conforme (ou 48 h sans réponse). Un vendeur ne touche rien sur un colis non reçu, et un acheteur ne paie pas pour rien.

## Operating Context

- Commande : panier, infos de livraison (nom, téléphone, adresse ou lieu, précisions), paiement en ligne. Le paiement est **simulé** tant que le prestataire n'est pas choisi.
- Livraison : le vendeur remet le colis au coursier et clique sur « Livraison envoyée ». L'acheteur est notifié à +6 h, puis relancé toutes les 4 h, avec un délai de 48 h. Il a trois réponses possibles : « tout est bon » (reversement), « problème » (réclamation avec photos) ou « pas reçu » (alerte, reversement suspendu).
- L'équipe arbitre les réclamations : reverser au vendeur ou rembourser l'acheteur.
- Notifications dans la cloche du site, e-mails transactionnels (mot de passe oublié) ; à chaque connexion, n8n envoie un e-mail au membre (texte à rédiger).
- Back-office technique Payload sur `/cms`, espace admin du site sur `/admin`.

## Capabilities and Constraints

- Stack en place : Next.js 16 (App Router), React 19, Tailwind 4, Payload 3 sur PostgreSQL. Front et serveur dans le même dépôt.
- Le front est réalisé par Gemini (`src/components/**`, `src/app/(frontend)/**`, `public/**`), le serveur par Claude. Les types partagés sont dans `src/lib/prototype-data.ts`.
- Monnaie : FCFA, entiers, format « 8 500 FCFA ».
- Une commande par vendeur. Article : titre, catégorie (modifiable par l'admin), prix, état (Neuf / Seconde main), taille selon la catégorie, description, jusqu'à 8 photos.
- Les photos d'un article ne sont publiques qu'une fois l'article publié.
- Non décidé : prestataire de paiement, prestataires de livraison, durée de conservation des données.

## Brand Commitments

Charte graphique validée (`docs/Footoovine - Charte graphique.pdf`, v1 du 7 décembre 2026). Elle est **obligatoire** pour toute refonte : les inspirations visuelles ne changent que la forme et la composition, jamais les couleurs, la police ni le logo.

- Logo unique : l'emblème illustré (médaillon de jeunes femmes qui trient des vêtements, lettrage script « Footoovine » rose). Fonds autorisés : blanc, rose-50, illu-crème. Interdits : violet, fond sombre, photo. Ni déformé, ni recoloré, ni ombré.
- Personnalité : chaleureuse, claire, locale. On tutoie (« Vends ce que tu ne portes plus »), phrases courtes, sans pression, ni majuscules criardes. Mots maison : vide-dressing, article, coup de cœur.
- Couleurs, typographie, formes et composants : voir la charte et DESIGN.md.

## Evidence on Hand

- Emblème : uniquement dans la charte PDF (extractible en JPEG 1254 px). `public/brand/` est vide. Les versions vectorielle, simplifiée et horizontale restent **à produire**.
- Photos réelles de 6 articles de démonstration : `public/images/articles/` (baskets, brume, chemise en lin, jean, robe, sac).
- Données de démonstration : `seed/index.ts` (vendeuses « Vendeuse Cotonou-01 »…, commandes, prix réels).
- Aucun avis client, aucune note, aucun chiffre de ventes et aucun témoignage réels : ne pas en inventer.
- Le cahier des charges ne prévoit **ni notes, ni avis, ni « faire une offre », ni messagerie, ni stories**. Les inspirations qui en montrent ne sont pas reprises pour ces fonctions.
- **Coups de cœur** (favoris) : ajoutés par la propriétaire le 8 décembre 2026, réservés aux membres connectés.

## Product Principles

1. La confiance d'abord : chaque statut d'argent (retenu, suspendu, reversé, remboursé) est lisible au premier coup d'œil.
2. Une action principale par écran.
3. Les vraies photos d'articles portent l'envie, pas la décoration.
4. Local et concret : FCFA, quartiers, Mobile Money, livraison par coursier.
5. Le téléphone est l'écran de référence : l'expérience mobile est la meilleure, pas une version réduite.

## Accessibility & Inclusion

Contraste texte d'au moins 4,5:1, imposé par la charte (pas de texte rose-500 ni violet-400 sous 24 px). Zones tactiles d'au moins 44 px. Connexions mobiles parfois lentes : photos légères et pages sobres.
