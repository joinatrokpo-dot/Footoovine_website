#!/usr/bin/env bash
# Installe les workflows Footoovine dans le conteneur n8n et lui donne le secret des webhooks (N8N_WEBHOOK_SECRET de .env).
#   ./tools/n8n/import.sh [nom-du-conteneur]   (n8n par défaut)
set -euo pipefail
cd "$(dirname "$0")/../.."
CONTAINER="${1:-n8n}"
set -a; . ./.env; set +a
[[ -n "${N8N_WEBHOOK_SECRET:-}" ]] || { echo "N8N_WEBHOOK_SECRET est vide dans .env (openssl rand -hex 32)." >&2; exit 1; }

# Le secret ne passe que par le conteneur, jamais par un fichier du dépôt.
SECRET="$N8N_WEBHOOK_SECRET" python3 -c 'import json,os;print(json.dumps([{"id":"ftvWebhookSecret","name":"Footoovine — secret des webhooks","type":"httpHeaderAuth","data":{"name":"x-footoovine-secret","value":os.environ["SECRET"]}}]))' \
  | docker exec -i "$CONTAINER" sh -c 'cat > /tmp/ftv-cred.json && n8n import:credentials --input=/tmp/ftv-cred.json; rm -f /tmp/ftv-cred.json'

for f in tools/n8n/*.json; do
  id="$(python3 -c 'import json,sys;print(json.load(open(sys.argv[1]))[0]["id"])' "$f")"
  docker cp "$f" "$CONTAINER:/tmp/ftv-workflow.json"
  docker exec "$CONTAINER" n8n import:workflow --input=/tmp/ftv-workflow.json
  docker exec "$CONTAINER" n8n publish:workflow --id="$id"
done
docker restart "$CONTAINER" >/dev/null
echo "Workflows installés ; n8n redémarre (les webhooks répondent après quelques secondes)."
