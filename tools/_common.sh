#!/usr/bin/env bash
# Fonctions partagées par start.sh, reload.sh et stop.sh. Ne pas lancer directement.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

RUN_DIR="$ROOT/tools/.run"
LOG_DIR="$ROOT/tools/logs"
DEV_PID_FILE="$RUN_DIR/dev.pid"
DEV_LOG="$LOG_DIR/dev.log"
NODE_MAJOR=22
NVM_VERSION=v0.40.3
DEFAULT_DB_USER="footoovine"
DEFAULT_DB_NAME="footoovine"
mkdir -p "$RUN_DIR" "$LOG_DIR"

info() { printf '\033[1;32m▸\033[0m %s\n' "$*"; }
warn() { printf '\033[1;33m!\033[0m %s\n' "$*"; }
fail() { printf '\033[1;31m✗\033[0m %s\n' "$*" >&2; exit 1; }

# Mode : « dev » (par défaut) ou « prod ».
parse_mode() {
  MODE="${1:-dev}"
  case "$MODE" in
    dev | prod) ;;
    *) fail "Mode inconnu : « $MODE ». Utiliser : dev (par défaut) ou prod." ;;
  esac
}

# --- Prérequis -------------------------------------------------------------

ensure_docker() {
  command -v docker >/dev/null || fail "Docker n'est pas installé : https://docs.docker.com/engine/install/"
  docker compose version >/dev/null 2>&1 || fail "Le plugin « docker compose » est absent : installer docker-compose-plugin."
  docker info >/dev/null 2>&1 || fail "Docker ne répond pas : démarrer le service (sudo systemctl start docker)
  ou ajouter votre utilisateur au groupe docker (sudo usermod -aG docker \$USER, puis se reconnecter)."
}

random_hex() {
  if command -v openssl >/dev/null; then openssl rand -hex "$1"; else tr -dc 'a-f0-9' </dev/urandom | head -c "$(($1 * 2))"; fi
}

# Lit un fichier d'environnement (.env par défaut) sans l'exécuter : CLÉ=valeur, commentaires ignorés.
load_env_file() {
  local file="${1:-.env}" line key value
  while IFS= read -r line || [[ -n "$line" ]]; do
    [[ "$line" =~ ^[[:space:]]*([A-Za-z_][A-Za-z0-9_]*)=(.*)$ ]] || continue
    key="${BASH_REMATCH[1]}"
    value="${BASH_REMATCH[2]}"
    value="$(sed -E 's/[[:space:]]+#.*$//; s/[[:space:]]+$//' <<<"$value")"
    [[ "$value" =~ ^\"(.*)\"$ || "$value" =~ ^\'(.*)\'$ ]] && value="${BASH_REMATCH[1]}"
    export "$key=$value"
  done <"$file"
}

# Crée .env à partir de .env.example au premier lancement, avec des secrets générés.
ensure_env() {
  if [[ ! -f .env ]]; then
    [[ -f .env.example ]] || fail ".env.example introuvable."
    local pg_password secret pg_user pg_db pg_port app_port
    pg_password="$(random_hex 16)"
    secret="$(random_hex 32)"
    # Reprend les valeurs par défaut éventuelles de .env.example pour construire DATABASE_URL.
    pg_user="$( (load_env_file .env.example; printf '%s' "${POSTGRES_USER:-$DEFAULT_DB_USER}") )"
    pg_db="$( (load_env_file .env.example; printf '%s' "${POSTGRES_DB:-$DEFAULT_DB_NAME}") )"
    pg_port="$( (load_env_file .env.example; printf '%s' "${POSTGRES_PORT:-5432}") )"
    app_port="$( (load_env_file .env.example; printf '%s' "${APP_PORT:-3004}") )"
    info "Création de .env avec des mots de passe générés…"
    sed -e "s|^POSTGRES_PASSWORD=.*|POSTGRES_PASSWORD=$pg_password|" \
      -e "s|^DATABASE_URL=.*|DATABASE_URL=postgres://$pg_user:$pg_password@localhost:$pg_port/$pg_db|" \
      -e "s|^PAYLOAD_SECRET=.*|PAYLOAD_SECRET=$secret|" \
      .env.example >.env
    if [[ "$MODE" == dev ]]; then
      # Développement : site local et clés de test Cloudflare (toujours valides si présentes dans .env.example).
      sed -i -e "s|^SITE_URL=.*|SITE_URL=http://localhost:$app_port|" \
        -e "s|^TURNSTILE_SITE_KEY=.*|TURNSTILE_SITE_KEY=1x00000000000000000000AA|" \
        -e "s|^TURNSTILE_SECRET_KEY=.*|TURNSTILE_SECRET_KEY=1x0000000000000000000000000000000AA|" .env
    else
      warn "Production : compléter .env (SITE_URL, SMTP_*, TURNSTILE_*, ROBOTS_ALLOW_INDEXING) puis ./tools/reload.sh prod"
    fi
    chmod 600 .env
  fi
  [[ "$MODE" == dev ]] && ensure_seed_accounts
  load_env_file
  PORT="${APP_PORT:-3004}"
}

# Écrit CLÉ=valeur dans .env si la clé est absente ou vide (ne remplace jamais une valeur existante).
set_env_default() {
  local key="$1" value="$2"
  if grep -qE "^$key=[[:space:]]*[^[:space:]#]" .env; then return; fi
  if grep -qE "^$key=" .env; then
    sed -i -E "s|^$key=.*|$key=$value|" .env
  else
    printf '%s=%s\n' "$key" "$value" >>.env
  fi
}

# Développement : le seed crée des vendeuses, des acheteuses et des commandes, donc aussi le compte admin
# (l'écran « premier compte » de Payload n'apparaît plus dès qu'un compte existe). Identifiants générés une fois.
ensure_seed_accounts() {
  set_env_default SEED_ADMIN_EMAIL admin@footoovine.local
  set_env_default SEED_ADMIN_PASSWORD "$(random_hex 8)"
  set_env_default SEED_DEMO_PASSWORD "$(random_hex 8)"
}

load_nvm() {
  export NVM_DIR="${NVM_DIR:-$HOME/.nvm}"
  # shellcheck disable=SC1091
  [[ -s "$NVM_DIR/nvm.sh" ]] && . "$NVM_DIR/nvm.sh"
  return 0
}

node_ok() {
  command -v node >/dev/null && [[ "$(node -p 'process.versions.node.split(".")[0]')" -ge $NODE_MAJOR ]]
}

# Développement : Node 22 (via nvm, installé si besoin) et pnpm (via corepack).
ensure_node() {
  load_nvm
  if ! node_ok; then
    if ! command -v nvm >/dev/null; then
      command -v curl >/dev/null || fail "curl est nécessaire pour installer Node (sudo apt install curl)."
      info "Installation de nvm $NVM_VERSION (gestionnaire de versions de Node)…"
      curl -fsSL "https://raw.githubusercontent.com/nvm-sh/nvm/$NVM_VERSION/install.sh" | bash >/dev/null
      load_nvm
    fi
    info "Installation de Node $NODE_MAJOR…"
    nvm install "$NODE_MAJOR" >/dev/null
    nvm alias default "$NODE_MAJOR" >/dev/null
  fi
  export COREPACK_ENABLE_DOWNLOAD_PROMPT=0
  command -v pnpm >/dev/null || corepack enable
  pnpm --version >/dev/null 2>&1 || fail "pnpm ne démarre pas : lancer « corepack enable » puis réessayer."
}

# Installe les dépendances au premier lancement, et de nouveau quand pnpm-lock.yaml change (git pull).
ensure_deps() {
  [[ -f package.json ]] || fail "package.json introuvable."
  if [[ -f pnpm-lock.yaml ]]; then
    if [[ ! -f node_modules/.modules.yaml || pnpm-lock.yaml -nt node_modules/.modules.yaml ]]; then
      info "Installation des dépendances (premier lancement : quelques minutes)…"
      pnpm install --frozen-lockfile
      touch node_modules/.modules.yaml
    fi
  elif [[ ! -d node_modules ]]; then
    info "Installation des dépendances…"
    pnpm install
  fi
}

# --- Services --------------------------------------------------------------

# Démarre la base de données et attend qu'elle accepte les connexions.
start_db() {
  info "Base de données…"
  docker compose up -d db >/dev/null 2>&1 || fail "Impossible de démarrer la base : docker compose up db"
  for _ in $(seq 1 90); do
    [[ "$(docker inspect -f '{{.State.Health.Status}}' "$(docker compose ps -q db)" 2>/dev/null)" == healthy ]] && {
      info "Base prête (127.0.0.1:${POSTGRES_PORT:-5432})."
      return
    }
    sleep 1
  done
  fail "La base ne répond pas : docker compose logs db"
}

db_query() {
  docker compose exec -T db psql -U "${POSTGRES_USER:-$DEFAULT_DB_USER}" -d "${POSTGRES_DB:-$DEFAULT_DB_NAME}" -tAc "$1" 2>/dev/null || true
}

dev_pid() { [[ -f "$DEV_PID_FILE" ]] && cat "$DEV_PID_FILE" || true; }

dev_running() {
  local pid
  pid="$(dev_pid)"
  [[ -n "$pid" ]] && kill -0 "$pid" 2>/dev/null
}

port_busy() { curl -s -o /dev/null --max-time 2 "http://localhost:${PORT:-3004}/" && return 0 || return 1; }

# Attend que le site réponde (premier démarrage : compilation, jusqu'à quelques minutes).
wait_for_site() {
  info "Attente du site sur http://localhost:$PORT …"
  for _ in $(seq 1 180); do
    if curl -s -o /dev/null --max-time 5 "http://localhost:$PORT/"; then
      info "Site prêt : http://localhost:$PORT  ·  admin : http://localhost:$PORT/admin"
      return
    fi
    if [[ "$MODE" == prod ]] && docker compose --profile prod logs app 2>/dev/null | grep -q "run Payload in dev mode"; then
      docker compose --profile prod stop app >/dev/null 2>&1
      fail "La base a été modifiée par le serveur de développement (sans migration) : la production refuse de démarrer dessus.
  En production, n'utilisez jamais « pnpm dev » sur la base ; ici, restaurez une sauvegarde ou utilisez une base dédiée."
    fi
    if [[ "$MODE" == dev ]] && ! dev_running; then
      fail "Le serveur s'est arrêté. Dernières lignes du journal :$(printf '\n')$(tail -n 20 "$DEV_LOG")"
    fi
    sleep 2
  done
  fail "Le site ne répond pas après 6 minutes. Journal : $([[ $MODE == dev ]] && echo "$DEV_LOG" || echo 'docker compose --profile prod logs app')"
}

start_dev_server() {
  if dev_running; then
    warn "Le serveur de développement tourne déjà (PID $(dev_pid))."
    return
  fi
  port_busy && fail "Le port $PORT est déjà occupé par un autre programme. Libérez-le ou arrêtez-le d'abord."
  # Next 16 refuse un second « next dev » dans le même dossier, même sur un autre port (verrou .next/dev/lock).
  local lock_pid
  lock_pid="$(sed -nE 's/.*"pid":([0-9]+).*/\1/p' .next/dev/lock 2>/dev/null || true)"
  [[ -n "$lock_pid" ]] && kill -0 "$lock_pid" 2>/dev/null &&
    fail "Un autre « next dev » tourne déjà dans ce dossier (PID $lock_pid, $(sed -nE 's/.*"appUrl":"([^"]+)".*/\1/p' .next/dev/lock)). Arrêtez-le : kill $lock_pid"
  info "Serveur de développement (journal : tools/logs/dev.log)…"
  # setsid : nouveau groupe de processus, pour pouvoir tout arrêter proprement (pnpm → next → workers).
  # PORT : Next écoute sur APP_PORT (sinon il prend 3000 et wait_for_site attend sur le mauvais port).
  PORT="$PORT" setsid nohup pnpm dev >"$DEV_LOG" 2>&1 </dev/null &
  echo $! >"$DEV_PID_FILE"
}

stop_dev_server() {
  if ! dev_running; then
    rm -f "$DEV_PID_FILE"
    return
  fi
  local pid
  pid="$(dev_pid)"
  info "Arrêt du serveur de développement (PID $pid)…"
  kill -TERM -- "-$pid" 2>/dev/null || kill -TERM "$pid" 2>/dev/null || true
  for _ in $(seq 1 15); do
    kill -0 "$pid" 2>/dev/null || break
    sleep 1
  done
  kill -0 "$pid" 2>/dev/null && kill -KILL -- "-$pid" 2>/dev/null || true
  rm -f "$DEV_PID_FILE"
}

prod_app_running() { [[ -n "$(docker compose --profile prod ps -q app 2>/dev/null)" ]]; }

# --- Après le démarrage ----------------------------------------------------

# Base vide : propose les données de démonstration (dev) et rappelle la création du premier compte admin.
first_run_hints() {
  local check_table="${SEED_CHECK_TABLE:-users}"
  if [[ "$MODE" == dev ]] && grep -q '"seed"[[:space:]]*:' package.json 2>/dev/null && [[ "$(db_query "select count(*) from $check_table")" == 0 ]]; then
    local answer=n
    if [[ -t 0 ]]; then
      read -r -p "$(printf '\033[1;33m?\033[0m') La base est vide. Charger les données de démonstration ? [O/n] " answer || true
      answer="${answer:-o}"
    fi
    if [[ "$answer" =~ ^[oOyY] ]]; then
      info "Chargement des données de démonstration…"
      pnpm seed
      info "Admin : $SEED_ADMIN_EMAIL / $SEED_ADMIN_PASSWORD  (site : /admin · Payload : /cms)"
      info "Comptes de démo (ex. vendeuse-cotonou-01@demo.footoovine.local) : mot de passe $SEED_DEMO_PASSWORD"
    else
      info "Données de démonstration : « pnpm seed » quand vous voulez (jamais en production)."
    fi
  fi
  if [[ "$(db_query 'select count(*) from users')" == 0 ]]; then
    info "Aucun compte : créez le premier compte administrateur sur http://localhost:$PORT/cms"
  fi
}
