#!/usr/bin/env bash
# Build the portfolio for GalaxyGate (linux/amd64), ship it, restart it.
#
#   scripts/deploy-gg.sh            build + ship + restart
#   scripts/deploy-gg.sh --no-up    build + ship only (old container keeps running)
#
# How prod is wired (no Coolify; its proxy, Traefik, is the only part still up):
#   ssh host "gg", ~/webstack/docker-compose.yml service "portfolio",
#   image portfolio:prod, env in ~/webstack/portfolio.env (the source of truth).
#
# The box (2 CPU / 3.8GB) can't build Next, so we build here and `docker load`
# it there. NEXT_PUBLIC_* values are inlined at build time, so they are read
# from the server's portfolio.env and passed as build args. The build also
# reaches the prod database through an SSH tunnel so prerendered pages ship
# with real content (ISR refreshes them every 60s regardless).
set -euo pipefail

HOST="${DEPLOY_HOST:-gg}"
STACK="~/webstack"
IMAGE="portfolio:prod"
TUNNEL_PORT="${TUNNEL_PORT:-55432}"
cd "$(dirname "$0")/.."

echo "› reading build vars from $HOST:$STACK/portfolio.env"
ENV_FILE="$(mktemp)"
trap 'rm -f "$ENV_FILE"; [[ -n "${TUNNEL_PID:-}" ]] && kill "$TUNNEL_PID" 2>/dev/null || true' EXIT
ssh "$HOST" "cat $STACK/portfolio.env" >"$ENV_FILE"

BUILD_ARGS=()
while IFS= read -r line; do
  [[ "$line" =~ ^NEXT_PUBLIC_[A-Z0-9_]+= ]] || continue
  key="${line%%=*}"
  val="${line#*=}"
  val="${val%\"}"; val="${val#\"}"
  BUILD_ARGS+=(--build-arg "$key=$val")
done <"$ENV_FILE"

if grep -q "FILL_ME" "$ENV_FILE"; then
  echo "✗ portfolio.env still has FILL_ME placeholders:"; grep -o "^[A-Z_]*=FILL_ME" "$ENV_FILE"; exit 1
fi

for required in NEXT_PUBLIC_URL NEXT_PUBLIC_WORKOS_REDIRECT_URI NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY; do
  grep -q "^$required=." "$ENV_FILE" || { echo "✗ $required is missing from portfolio.env"; exit 1; }
done

echo "› tunnelling to the prod database for prerendering"
PG_IP="$(ssh "$HOST" "docker inspect -f '{{range .NetworkSettings.Networks}}{{.IPAddress}} {{end}}' nevi-postgres" | awk '{print $1}')"
ssh -N -L "$TUNNEL_PORT:$PG_IP:5432" "$HOST" &
TUNNEL_PID=$!
sleep 2
DB_URL="$(grep '^DATABASE_URL=' "$ENV_FILE" | cut -d= -f2- | tr -d '"' \
  | sed -E "s#^(.*)@[^@/]+/#\1@host.docker.internal:$TUNNEL_PORT/#")"

echo "› building $IMAGE for linux/amd64 (slow under emulation: ~10-25 min)"
docker buildx build \
  --platform linux/amd64 \
  --load \
  -t "$IMAGE" \
  "${BUILD_ARGS[@]}" \
  --build-arg "DATABASE_URL=$DB_URL" \
  --build-arg "NODE_OPTIONS=--max-old-space-size=6144" \
  .

kill "$TUNNEL_PID" 2>/dev/null || true
unset TUNNEL_PID

echo "› shipping image to $HOST (keeps the old one as portfolio:previous)"
ssh "$HOST" "docker image inspect $IMAGE >/dev/null 2>&1 && docker tag $IMAGE portfolio:previous || true"
docker save "$IMAGE" | gzip -1 | ssh "$HOST" "gunzip | docker load"

if [[ "${1:-}" == "--no-up" ]]; then
  echo "✓ shipped. Start it with: ssh $HOST 'cd $STACK && docker compose up -d portfolio'"
  exit 0
fi

echo "› restarting the portfolio container"
ssh "$HOST" "cd $STACK && docker compose up -d portfolio"
sleep 8
ssh "$HOST" "docker logs --tail 20 portfolio"
echo "✓ deployed. Roll back with:"
echo "  ssh $HOST 'docker tag portfolio:previous $IMAGE && cd $STACK && docker compose up -d portfolio'"
