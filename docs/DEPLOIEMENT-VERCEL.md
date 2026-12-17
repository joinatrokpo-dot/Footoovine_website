# Déployer Footoovine sur Vercel + Supabase (gratuit, sans carte bancaire)

Vercel fait tourner le site, Supabase fournit la base PostgreSQL et le stockage des photos.
Le design et le code du site ne changent pas ; seules les variables d'environnement diffèrent du serveur Docker.

> Limites des offres gratuites (à revérifier sur leurs sites) : Vercel « Hobby » est prévu pour un usage
> non commercial (phase de test) ; Supabase met en pause un projet gratuit inactif une semaine (bouton « Restore »).

## 1. Supabase (base + photos)

1. Créer un compte sur <https://supabase.com> (connexion avec GitHub possible), puis **New project**.
   - Région : la plus proche du Bénin proposée (ex. Europe — Paris / Francfort).
   - Noter le **mot de passe de la base**.
2. **Connect** (en haut) → onglet **ORMs / Connection string** → **Transaction pooler** (port 6543).
   Copier l'URL, remplacer `[YOUR-PASSWORD]` : c'est `DATABASE_URL`.
   (La connexion directe est en IPv6 seulement et ne marche pas depuis Vercel.)
3. **Storage** → **New bucket** → nom `media`, **privé** (ne pas cocher « Public »).
4. **Storage** → **S3 Configuration** (ou Settings → S3 connection) :
   - copier l'**Endpoint** → `S3_ENDPOINT`, la **Region** → `S3_REGION` ;
   - **New access key** → `S3_ACCESS_KEY_ID` et `S3_SECRET_ACCESS_KEY`.
   - `S3_BUCKET=media`.

## 2. Remplir la base (une seule fois, depuis ton PC)

Dans un fichier `.env.vercel` local (jamais commité), mettre les valeurs ci-dessus + `PAYLOAD_SECRET`,
`SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`, puis :

```sh
set -a; . ./.env.vercel; set +a
pnpm payload migrate     # crée les tables dans Supabase
pnpm seed                # catégories, articles de démo, compte admin ; photos envoyées dans le bucket
```

## 3. Vercel (le site)

1. Créer un compte sur <https://vercel.com> **avec GitHub** (offre Hobby, sans carte).
2. **Add New → Project** → importer le dépôt `Footoovine_website`, branche de production : `main`
   (fusionner `feat/payload-setup` avant, ou choisir cette branche).
3. Framework : Next.js (détecté). Laisser les commandes par défaut.
4. **Environment Variables** (Production + Preview) :

| Variable | Valeur |
|---|---|
| `DATABASE_URL` | URL « Transaction pooler » de Supabase |
| `PAYLOAD_SECRET` | `openssl rand -hex 32` (la même que pour le seed) |
| `SITE_URL` | `https://<projet>.vercel.app` (puis le vrai domaine) |
| `S3_BUCKET`, `S3_ENDPOINT`, `S3_REGION`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` | voir §1 |
| `CRON_SECRET` | `openssl rand -hex 32` |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM_ADDRESS` | Gmail : `smtp.gmail.com`, port `465`, `footoovine@gmail.com` et un mot de passe d'application (compte Google › Sécurité › Validation en deux étapes › Mots de passe des applications) ; vide = pas d'e-mails envoyés |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` | `pnpm exec web-push generate-vapid-keys` (une seule fois, à garder) ; vide = pas de notifications push, seulement la cloche |
| `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` | Cloudflare Turnstile (gratuit) ; vide = anti-spam coupé |
| `ROBOTS_ALLOW_INDEXING` | `false` pendant les tests, `true` au lancement |

`N8N_*` : laisser vide (n8n n'est pas hébergé sur Vercel).

5. **Deploy**. Les migrations s'appliquent aussi automatiquement au premier démarrage.

## 4. Les délais de retour (6 h / 48 h)

Le site n'a pas de processus permanent sur Vercel : un appel planifié lance les tâches.

- `vercel.json` déclare un Vercel Cron **une fois par jour** (maximum de l'offre Hobby), qui envoie
  `Authorization: Bearer CRON_SECRET` tout seul.
- Pour un rythme réel (toutes les 15 min), créer un compte gratuit sur <https://cron-job.org> :
  URL `https://<projet>.vercel.app/api/payload-jobs/run`, méthode GET, toutes les 15 minutes,
  en-tête `Authorization: Bearer <CRON_SECRET>`.

## 5. Vérifier

- `https://<projet>.vercel.app` : l'accueil affiche les vêtements de démo avec leurs photos.
- `/connexion` avec le compte admin du seed, puis `/admin`.
- Mettre un article en vente avec plusieurs photos (elles sont réduites dans le navigateur avant l'envoi).

## Sauvegardes

Supabase gratuit ne garde pas de sauvegardes téléchargeables. Depuis ton PC :
`pg_dump "$DATABASE_URL" -Fc -f backups/footoovine-$(date +%F).dump` (URL « Session pooler », port 5432).

## Nommer des admins

`ADMINS="a@exemple.com|Prénom|Nom,b@exemple.com" pnpm grant-admins` (`NO_MAIL=1` : sans e-mail) (avec les variables de production chargées).
Chaque adresse devient admin avec tous les droits sauf « Comptes », réservé à l'administratrice principale.
Un compte manquant est créé. La personne reçoit l'e-mail « Bienvenue dans l'équipe Footoovine » avec le lien
pour choisir son mot de passe. Nommer un admin depuis `/cms` envoie le même e-mail.
