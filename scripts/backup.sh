#!/usr/bin/env bash
# Sauvegarde de la base PostgreSQL et des médias (photos, justificatifs) dans ./backups. Conserve 14 jours.
# Chaque nuit : ./tools/backup-cron.sh install. Vérifier une sauvegarde : ./scripts/restore.sh --check.
set -euo pipefail
cd "$(dirname "$0")/.."

set -a; . ./.env; set +a
DATE=$(date +%F)
mkdir -p backups
MEDIA_VOLUME="$(basename "$PWD" | tr '[:upper:]' '[:lower:]')_media"

# Écrit dans un fichier temporaire : une sauvegarde coupée en route ne remplace jamais une bonne.
docker compose exec -T db pg_dump -U "${POSTGRES_USER:-footoovine}" -Fc "${POSTGRES_DB:-footoovine}" > "backups/.footoovine-$DATE.tmp"
mv "backups/.footoovine-$DATE.tmp" "backups/footoovine-$DATE.dump"

# Production : volume Docker des médias. Développement : dossier MEDIA_DIR de la machine.
if docker volume inspect "$MEDIA_VOLUME" >/dev/null 2>&1; then
  docker run --rm -v "$MEDIA_VOLUME":/data:ro -v "$PWD/backups":/backup alpine tar czf "/backup/.media-$DATE.tmp" -C /data .
else
  tar czf "backups/.media-$DATE.tmp" -C "${MEDIA_DIR:-./media}" .
fi
mv "backups/.media-$DATE.tmp" "backups/media-$DATE.tar.gz"

find backups -name 'footoovine-*.dump' -mtime +14 -delete
find backups -name 'media-*.tar.gz' -mtime +14 -delete
echo "$(date '+%F %T') sauvegarde OK : $(du -sh backups | cut -f1) au total"
