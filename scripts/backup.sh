#!/usr/bin/env bash
# Sauvegarde de la base PostgreSQL et du volume des médias (photos, justificatifs) dans ./backups.
# Conserve 14 jours. À programmer chaque nuit (cron : 0 3 * * * /chemin/vers/scripts/backup.sh).
set -euo pipefail
cd "$(dirname "$0")/.."

set -a; . ./.env; set +a
DATE=$(date +%F)
mkdir -p backups
MEDIA_VOLUME="$(basename "$PWD" | tr '[:upper:]' '[:lower:]')_media"

docker compose exec -T db pg_dump -U "${POSTGRES_USER:-footoovine}" -Fc "${POSTGRES_DB:-footoovine}" > "backups/footoovine-$DATE.dump"
docker run --rm -v "$MEDIA_VOLUME":/data:ro -v "$PWD/backups":/backup alpine tar czf "/backup/media-$DATE.tar.gz" -C /data .

find backups -name 'footoovine-*.dump' -mtime +14 -delete
find backups -name 'media-*.tar.gz' -mtime +14 -delete
echo "$(date '+%F %T') sauvegarde OK : $(du -sh backups | cut -f1) au total"
