#!/usr/bin/env bash
# Programme la sauvegarde chaque nuit à 3 h (crontab de l'utilisateur courant).
#   ./tools/backup-cron.sh install | remove | status
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
TAG="# footoovine-backup $ROOT"
LINE="0 3 * * * cd '$ROOT' && ./scripts/backup.sh >> '$ROOT/backups/backup.log' 2>&1 $TAG"

# Lu en entier avant toute écriture : la crontab n'est jamais lue et réécrite en même temps.
OTHERS="$(crontab -l 2>/dev/null | grep -vF "$TAG" || true)"
write() { printf '%s\n' "$@" | { grep -v '^$' || true; } | crontab -; }

case "${1:-status}" in
  install)
    mkdir -p "$ROOT/backups"
    write "$OTHERS" "$LINE"
    echo "Sauvegarde programmée chaque nuit à 3 h. Journal : backups/backup.log" ;;
  remove)
    write "$OTHERS"
    echo "Sauvegarde nocturne retirée." ;;
  status)
    if crontab -l 2>/dev/null | grep -qF "$TAG"; then echo "Programmée : $(crontab -l | grep -F "$TAG")"; else echo "Non programmée."; fi
    tail -n 3 "$ROOT/backups/backup.log" 2>/dev/null || true ;;
  *) echo "Usage : $0 install | remove | status" >&2; exit 1 ;;
esac
