#!/usr/bin/env bash
# Restaure une sauvegarde de ./backups (la plus récente par défaut).
#   ./scripts/restore.sh --check [AAAA-MM-JJ]  vérifie la sauvegarde dans une base jetable, sans rien toucher ;
#   ./scripts/restore.sh AAAA-MM-JJ            remplace la base ET les médias actuels (demande confirmation).
set -euo pipefail
cd "$(dirname "$0")/.."

set -a; . ./.env; set +a
USER_DB="${POSTGRES_USER:-footoovine}"
DB="${POSTGRES_DB:-footoovine}"
MEDIA_VOLUME="$(basename "$PWD" | tr '[:upper:]' '[:lower:]')_media"
psql() { docker compose exec -T db psql -v ON_ERROR_STOP=1 -U "$USER_DB" "$@"; }

CHECK=false
[[ "${1:-}" == --check ]] && { CHECK=true; shift; }
DATE="${1:-$(ls backups/footoovine-*.dump 2>/dev/null | sort | tail -1 | sed -E 's/.*footoovine-(.*)\.dump/\1/')}"
DUMP="backups/footoovine-$DATE.dump"
MEDIA="backups/media-$DATE.tar.gz"
[[ -n "$DATE" && -f "$DUMP" && -f "$MEDIA" ]] || { echo "Sauvegarde introuvable : $DUMP et $MEDIA" >&2; exit 1; }

if $CHECK; then
  TMP=footoovine_restore_check
  psql -d postgres -c "DROP DATABASE IF EXISTS $TMP" -c "CREATE DATABASE $TMP" >/dev/null
  trap 'psql -d postgres -c "DROP DATABASE IF EXISTS '"$TMP"'" >/dev/null' EXIT
  docker compose exec -T db pg_restore -U "$USER_DB" -d "$TMP" --no-owner --exit-on-error < "$DUMP"
  for t in users articles orders payouts; do
    printf '%-9s %s\n' "$t" "$(psql -d "$TMP" -Atc "SELECT count(*) FROM $t")"
  done
  tar tzf "$MEDIA" >/dev/null && echo "médias   $(tar tzf "$MEDIA" | grep -vc '/$') fichiers lisibles"
  echo "Sauvegarde du $DATE vérifiée."
  exit 0
fi

read -r -p "Remplacer la base « $DB » et les médias par la sauvegarde du $DATE ? Tape « oui » : " ok
[[ "$ok" == oui ]] || { echo "Annulé."; exit 1; }
docker compose stop app 2>/dev/null || true
docker compose exec -T db pg_restore -U "$USER_DB" -d "$DB" --clean --if-exists --no-owner --exit-on-error < "$DUMP"
if docker volume inspect "$MEDIA_VOLUME" >/dev/null 2>&1; then
  docker run --rm -v "$MEDIA_VOLUME":/data -v "$PWD/backups":/backup:ro alpine \
    sh -c "find /data -mindepth 1 -delete && tar xzf /backup/media-$DATE.tar.gz -C /data"
else
  dir="${MEDIA_DIR:-./media}"; mkdir -p "$dir"
  find "$dir" -mindepth 1 -delete && tar xzf "$MEDIA" -C "$dir"
fi
echo "Restauration du $DATE terminée. Relance le site (./tools/reload.sh prod en production)."
