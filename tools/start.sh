#!/usr/bin/env bash
# Démarre tous les services du site. Au premier lancement (clone tout neuf), installe aussi ce qui manque :
# .env (secrets générés), Node 22 + pnpm (dev), dépendances, puis propose les données de démonstration.
#   ./tools/start.sh        développement : base (Docker) + serveur Next/Payload en arrière-plan
#   ./tools/start.sh prod   production   : base + application (image Docker standalone, reconstruite si besoin)
# Prérequis : Docker (avec docker compose). Le reste est installé automatiquement.
source "$(dirname "${BASH_SOURCE[0]}")/_common.sh"
parse_mode "${1:-}"
ensure_docker
ensure_env

if [[ "$MODE" == dev ]]; then
  prod_app_running && fail "L'application de production tourne déjà : ./tools/stop.sh d'abord."
  ensure_node
  ensure_deps
  start_db
  start_dev_server
else
  dev_running && fail "Le serveur de développement tourne déjà : ./tools/stop.sh d'abord."
  start_db
  info "Application de production (construction de l'image si nécessaire)…"
  docker compose --profile prod up -d --build app
fi

wait_for_site
first_run_hints
