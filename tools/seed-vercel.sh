#!/usr/bin/env bash
# Charge les données de démonstration dans la base du déploiement de TEST sur Vercel.
# Prérequis : fichier .env.vercel (jamais versionné).
# Usage : ./tools/seed-vercel.sh [--reset]   (--reset : supprime d'abord tous les contenus, comptes conservés)
# Utilise le mode production : les migrations sont appliquées (jamais de modification directe de la base),
# et les images sont envoyées sur Vercel Blob.
source "$(dirname "${BASH_SOURCE[0]}")/_common.sh"
MODE=dev

[[ -f .env.vercel ]] || fail "Fichier .env.vercel absent."
load_env_file .env.vercel
for var in DATABASE_URL BLOB_READ_WRITE_TOKEN PAYLOAD_SECRET SITE_URL; do
  [[ -n "${!var:-}" ]] || fail "$var manquant dans .env.vercel."
done
[[ "$DATABASE_URL" == *localhost* || "$DATABASE_URL" == *127.0.0.1* ]] &&
  fail "DATABASE_URL pointe vers la base locale : mettre l'adresse de la base Vercel (Neon)."

ensure_node
ensure_deps
# Dossier médias vide : Payload ne renomme pas les fichiers (« -1 ») à cause des médias locaux de développement.
MEDIA_DIR="$(mktemp -d)"
export MEDIA_DIR
trap 'rm -rf "$MEDIA_DIR"' EXIT
if [[ "${1:-}" == "--reset" ]]; then
  info "Suppression des contenus existants sur $SITE_URL (comptes conservés)…"
  NODE_ENV=production pnpm seed:clear -- --yes
fi
info "Chargement des données de démonstration sur $SITE_URL…"
NODE_ENV=production pnpm seed
info "Terminé. Vérifier sur $SITE_URL"
