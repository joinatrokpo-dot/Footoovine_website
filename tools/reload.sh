#!/usr/bin/env bash
# Redémarre le site (la base reste en marche, les données ne sont pas touchées).
#   ./tools/reload.sh        développement : relance le serveur Next/Payload (prend en compte .env, next.config…)
#                            et réinstalle les dépendances si elles ont changé (après un git pull)
#   ./tools/reload.sh prod   production   : reconstruit l'image avec le code actuel et redémarre l'application
#                            (les migrations de base s'appliquent automatiquement au démarrage)
source "$(dirname "${BASH_SOURCE[0]}")/_common.sh"
parse_mode "${1:-}"
ensure_docker
ensure_env

if [[ "$MODE" == dev ]]; then
  ensure_node
  ensure_deps
  start_db
  stop_dev_server
  start_dev_server
else
  start_db
  info "Reconstruction et redémarrage de l'application de production…"
  docker compose --profile prod up -d --build app
fi

wait_for_site
