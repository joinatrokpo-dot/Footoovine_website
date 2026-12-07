#!/usr/bin/env bash
# Arrête tous les services : serveur de développement, application de production et base de données.
# Les données (base, médias) sont conservées dans les volumes Docker.
#   ./tools/stop.sh             tout arrêter
#   ./tools/stop.sh --keep-db   arrêter le site mais laisser la base en marche
source "$(dirname "${BASH_SOURCE[0]}")/_common.sh"

stop_dev_server

if prod_app_running; then
  info "Arrêt de l'application de production…"
  docker compose --profile prod stop app >/dev/null 2>&1
fi

if [[ "${1:-}" == "--keep-db" ]]; then
  info "Base de données laissée en marche."
else
  info "Arrêt de la base de données…"
  docker compose stop db >/dev/null 2>&1 || true
fi

info "Tout est arrêté."
