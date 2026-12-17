#!/usr/bin/env bash
# One-command deploy of nev.so to GalaxyGate.
#
#   scripts/deploy-gg.sh           everything below
#   scripts/deploy-gg.sh --check   preflight only: env, migrations, docker. Changes nothing.
#
# What it does, in order (each step stops the run if it fails):
#   1. preflight   ssh + Docker Desktop (started if closed), warns on uncommitted code
#   2. env         first deploy only: asks for the missing secrets and writes them to
#                  gg:~/webstack/portfolio.env.next (the new env stays staged until step 6)
#   3. database    backs up, then applies any deploy/migrations/*.sql not yet recorded
#                  in the deploy_migrations table (one transaction per file)
#   4. build       linux/amd64 image on this Mac, prerendered against the prod database
#   5. ship        docker save | ssh | docker load (old image kept as portfolio:previous)
#   6. cutover     swaps in the new env, restarts the container
#   7. verify      homepage 200 + /api/health postgres & workos passing, else AUTO ROLLBACK
#   8. cron        installs the daily view-count / watch-time crons (idempotent)
#
# How prod is wired: no Coolify (only its Traefik proxy runs). ~/webstack/docker-compose.yml
# service "portfolio", image portfolio:prod, env_file portfolio.env.
set -euo pipefail

HOST="${DEPLOY_HOST:-gg}"
STACK="webstack"           # relative to the remote home dir
IMAGE="portfolio:prod"
TUNNEL_PORT="${TUNNEL_PORT:-55432}"
CHECK_ONLY=0
[[ "${1:-}" == "--check" ]] && CHECK_ONLY=1
cd "$(dirname "$0")/.."

say()  { printf '\n\033[1;35m› %s\033[0m\n' "$*"; }
ok()   { printf '\033[32m  ✓ %s\033[0m\n' "$*"; }
warn() { printf '\033[33m  ! %s\033[0m\n' "$*"; }
die()  { printf '\n\033[1;31m✗ %s\033[0m\n' "$*" >&2; exit 1; }
remote() { ssh "$HOST" "cd ~/$STACK && $1"; }

WORK="$(mktemp -d)"
chmod 700 "$WORK"
cleanup() {
  rm -rf "$WORK"
  [[ -n "${TUNNEL_PID:-}" ]] && kill "$TUNNEL_PID" 2>/dev/null || true
}
trap cleanup EXIT

envget() { grep -E "^$1=" "$WORK/env" | tail -1 | cut -d= -f2- | sed -E 's/^"(.*)"$/\1/' || true; }
envset() { # envset KEY VALUE  (replaces or appends, no escape processing)
  if grep -qE "^$1=" "$WORK/env"; then
    K="$1" V="$2" awk -F= '$1==ENVIRON["K"]{print ENVIRON["K"]"="ENVIRON["V"]; next} {print}' "$WORK/env" >"$WORK/env.tmp"
    mv "$WORK/env.tmp" "$WORK/env"
  else
    printf '%s=%s\n' "$1" "$2" >>"$WORK/env"
  fi
}

# ── 1. preflight ────────────────────────────────────────────────────────────
say "preflight"
ssh -o ConnectTimeout=10 "$HOST" true 2>/dev/null || die "can't ssh to $HOST"
ok "ssh $HOST"

if ! docker info >/dev/null 2>&1; then
  warn "Docker Desktop isn't running, starting it"
  open -a Docker
  for _ in $(seq 1 60); do docker info >/dev/null 2>&1 && break; sleep 2; done
  docker info >/dev/null 2>&1 || die "Docker Desktop didn't start; open it and re-run"
fi
ok "docker"

SHA="$(git rev-parse --short HEAD)"
BRANCH="$(git rev-parse --abbrev-ref HEAD)"
if [[ -n "$(git status --porcelain -- . ':!.tmp_ref')" ]]; then
  warn "uncommitted changes will be deployed too (building the working tree, not $SHA)"
fi
ok "code: $BRANCH @ $SHA"

# ── 2. env ──────────────────────────────────────────────────────────────────
say "env"
FIRST=0
if remote "test -f portfolio.env.next"; then
  FIRST=1
  ssh "$HOST" "cat ~/$STACK/portfolio.env.next" >"$WORK/env"
  ok "first deploy of the WorkOS release: using staged portfolio.env.next"
else
  ssh "$HOST" "cat ~/$STACK/portfolio.env" >"$WORK/env"
  ok "using live portfolio.env"
fi
chmod 600 "$WORK/env"

MISSING="$(grep -oE '^[A-Z0-9_]+=FILL_ME' "$WORK/env" | cut -d= -f1 || true)"
NEED_CREATOR=0
[[ -z "$(envget CREATOR_WORKOS_ID)" && -z "$(envget CREATOR_EMAIL)" ]] && NEED_CREATOR=1

if [[ -n "$MISSING" || $NEED_CREATOR == 1 ]]; then
  [[ $CHECK_ONLY == 1 ]] && die "still to fill: $(echo $MISSING) $([[ $NEED_CREATOR == 1 ]] && echo CREATOR_EMAIL). Run without --check to be asked for them."
  cat <<'TXT'

  Before pasting the secrets, make sure the dashboards are set up:

  WorkOS → switch to the PRODUCTION environment
    • Redirects: redirect URI      https://nev.so/callback   (set as default)
                 sign-in endpoint  https://nev.so/auth/sign-in
                 sign-out redirect https://nev.so
    • Authentication → Google: enabled, using your own Google OAuth client
    • API Keys: copy the API key (sk_…) and Client ID (client_…)

  Stripe → LIVE mode
    • Developers → Webhooks → add endpoint https://nev.so/api/stripe/webhook
      events: checkout.session.completed, customer.subscription.*, invoice.*,
              payment_intent.succeeded, charge.refunded, charge.dispute.*
      then copy its signing secret (whsec_…)
    • Settings → Billing → Customer portal: save it once; turn on
      "limit customers to one subscription"

TXT
  read -r -p "  Dashboards done? [y/N] " yn
  [[ "$yn" == [yY]* ]] || die "do the dashboards first, then re-run"

  for key in $MISSING; do
    case "$key" in
      WORKOS_API_KEY) hint="sk_" ;;
      WORKOS_CLIENT_ID) hint="client_" ;;
      STRIPE_WEBHOOK_SECRET) hint="whsec_" ;;
      *) hint="" ;;
    esac
    while :; do
      read -r -s -p "  $key${hint:+ ($hint…)}: " val; echo
      val="$(printf '%s' "$val" | tr -d '[:space:]')"
      [[ -z "$val" ]] && { warn "empty, try again"; continue; }
      if [[ -n "$hint" && "$val" != "$hint"* ]]; then
        warn "doesn't start with $hint (test/staging key?)"
        read -r -p "  use it anyway? [y/N] " yn; [[ "$yn" == [yY]* ]] || continue
      fi
      break
    done
    envset "$key" "$val"
  done

  if [[ $NEED_CREATOR == 1 ]]; then
    echo "  Your first sign-in with this email takes over your existing creator account."
    read -r -p "  CREATOR_EMAIL (the email you sign in to WorkOS with): " val
    val="$(printf '%s' "$val" | tr -d '[:space:]')"
    [[ "$val" == *@* ]] || die "that doesn't look like an email"
    envset CREATOR_EMAIL "$val"
  fi

  TARGET="portfolio.env"; [[ $FIRST == 1 ]] && TARGET="portfolio.env.next"
  ssh "$HOST" "umask 077 && cat > ~/$STACK/$TARGET.tmp && mv ~/$STACK/$TARGET.tmp ~/$STACK/$TARGET" <"$WORK/env"
  ok "saved to $HOST:~/$STACK/$TARGET"
fi

# Consultancy leads go to Discord: copy the webhook from .env.local if the
# server env doesn't have one (without it, enquiries never reach Discord)
if [[ -z "$(envget CONSULTANCY_WEBHOOK_URL)" ]]; then
  LOCAL_HOOK="$(grep -E '^CONSULTANCY_WEBHOOK_URL=' .env.local 2>/dev/null | tail -1 | cut -d= -f2- | sed -E 's/^"(.*)"$/\1/' || true)"
  if [[ -n "$LOCAL_HOOK" && $CHECK_ONLY != 1 ]]; then
    envset CONSULTANCY_WEBHOOK_URL "$LOCAL_HOOK"
    TARGET="portfolio.env"; [[ $FIRST == 1 ]] && TARGET="portfolio.env.next"
    ssh "$HOST" "umask 077 && cat > ~/$STACK/$TARGET.tmp && mv ~/$STACK/$TARGET.tmp ~/$STACK/$TARGET" <"$WORK/env"
    ok "CONSULTANCY_WEBHOOK_URL copied from .env.local to $HOST:~/$STACK/$TARGET"
  else
    warn "CONSULTANCY_WEBHOOK_URL is empty: consultancy enquiries won't reach Discord"
  fi
fi

for required in DATABASE_URL NEXT_PUBLIC_URL NEXT_PUBLIC_WORKOS_REDIRECT_URI NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY \
  WORKOS_API_KEY WORKOS_CLIENT_ID WORKOS_COOKIE_PASSWORD STRIPE_SECRET_KEY STRIPE_WEBHOOK_SECRET CRON_SECRET; do
  [[ -n "$(envget "$required")" ]] || die "$required is empty in the env file"
done
(( $(envget WORKOS_COOKIE_PASSWORD | wc -c) > 32 )) || die "WORKOS_COOKIE_PASSWORD must be 32+ characters"
grep -q "FILL_ME" "$WORK/env" && die "env file still has FILL_ME placeholders"
ok "all required values present"

BUILD_ARGS=()
while IFS= read -r line; do
  [[ "$line" =~ ^NEXT_PUBLIC_[A-Z0-9_]+= ]] || continue
  key="${line%%=*}"; val="${line#*=}"; val="${val%\"}"; val="${val#\"}"
  BUILD_ARGS+=(--build-arg "$key=$val")
done <"$WORK/env"

# ── 3. database ─────────────────────────────────────────────────────────────
say "database"
DB_URL="$(envget DATABASE_URL)"
DB_USER="$(printf '%s' "$DB_URL" | sed -E 's#^[a-z]+://([^:@/]+).*#\1#')"
DB_NAME="$(printf '%s' "$DB_URL" | sed -E 's#^.*/([^/?]+)(\?.*)?$#\1#')"
psql_remote() { ssh "$HOST" "docker exec -i nevi-postgres psql -U '$DB_USER' -d '$DB_NAME' -v ON_ERROR_STOP=1 -qAt $*"; }

psql_remote "-c 'select 1'" >/dev/null || die "can't reach database $DB_NAME as $DB_USER in nevi-postgres"
APPLIED=""
if [[ "$(psql_remote "-c \"select to_regclass('deploy_migrations') is not null\"")" == "t" ]]; then
  APPLIED="$(psql_remote "-c 'select name from deploy_migrations'")"
elif [[ $CHECK_ONLY == 0 ]]; then
  psql_remote "-c 'create table deploy_migrations (name text primary key, applied_at timestamptz not null default now())'" >/dev/null
fi

PENDING=()
for f in deploy/migrations/*.sql; do
  [[ -e "$f" ]] || continue
  name="$(basename "$f")"
  grep -qxF "$name" <<<"$APPLIED" || PENDING+=("$f")
done

if (( ${#PENDING[@]} == 0 )); then
  ok "no pending migrations"
elif [[ $CHECK_ONLY == 1 ]]; then
  for f in "${PENDING[@]}"; do warn "pending: $(basename "$f")"; done
else
  BACKUP="backups/$DB_NAME-$(date +%Y-%m-%d-%H%M).sql.gz"
  remote "mkdir -p backups && docker exec nevi-postgres pg_dump -U '$DB_USER' '$DB_NAME' | gzip > $BACKUP && test \$(gzip -dc $BACKUP | head -c 1000 | wc -c) -gt 0" \
    || die "database backup failed, nothing applied"
  ok "backup: $HOST:~/$STACK/$BACKUP"
  for f in "${PENDING[@]}"; do
    name="$(basename "$f")"
    { cat "$f"; printf "\ninsert into deploy_migrations (name) values ('%s');\n" "$name"; } \
      | psql_remote "-1" >/dev/null \
      || die "migration $name failed and was rolled back (nothing changed). The live site is untouched."
    ok "applied $name"
  done
fi

if [[ $CHECK_ONLY == 1 ]]; then
  say "check passed. Run scripts/deploy-gg.sh to deploy."
  exit 0
fi

# ── 4. build ────────────────────────────────────────────────────────────────
say "building $IMAGE for linux/amd64 (~10 min)"
PG_IP="$(ssh "$HOST" "docker inspect -f '{{range .NetworkSettings.Networks}}{{.IPAddress}} {{end}}' nevi-postgres" | awk '{print $1}')"
ssh -N -o ExitOnForwardFailure=yes -L "$TUNNEL_PORT:$PG_IP:5432" "$HOST" &
TUNNEL_PID=$!
sleep 3
kill -0 "$TUNNEL_PID" 2>/dev/null || die "database tunnel failed (is port $TUNNEL_PORT in use? set TUNNEL_PORT=…)"
BUILD_DB_URL="$(printf '%s' "$DB_URL" | sed -E "s#^(.*)@[^@/]+/#\1@host.docker.internal:$TUNNEL_PORT/#")"

START=$(date +%s)
docker buildx build \
  --platform linux/amd64 \
  --load \
  -t "$IMAGE" \
  --label "org.opencontainers.image.revision=$SHA" \
  "${BUILD_ARGS[@]}" \
  --build-arg "DATABASE_URL=$BUILD_DB_URL" \
  --build-arg "NODE_OPTIONS=--max-old-space-size=6144" \
  . || die "build failed. Nothing was shipped; the live site is untouched."
kill "$TUNNEL_PID" 2>/dev/null || true
unset TUNNEL_PID
ok "built in $(( ($(date +%s) - START) / 60 )) min"

# ── 5. ship ─────────────────────────────────────────────────────────────────
say "shipping to $HOST"
ssh "$HOST" "docker image inspect $IMAGE >/dev/null 2>&1 && docker tag $IMAGE portfolio:previous || true"
docker save "$IMAGE" | gzip -1 | ssh "$HOST" "gunzip | docker load" >/dev/null
ok "loaded on $HOST (previous image kept as portfolio:previous)"

# ── 6. cutover ──────────────────────────────────────────────────────────────
say "restarting"
rollback() {
  printf '\n\033[1;31m✗ %s — rolling back\033[0m\n' "$1" >&2
  echo "  last logs:"; ssh "$HOST" "docker logs --tail 40 portfolio" 2>&1 | sed 's/^/    /'
  if [[ $FIRST == 1 ]]; then
    remote "mv portfolio.env portfolio.env.next && cp -p portfolio.env.prev portfolio.env"
  else
    remote "cp -p portfolio.env.prev portfolio.env"
  fi
  remote "docker tag portfolio:previous $IMAGE && docker compose up -d portfolio" >/dev/null 2>&1
  die "rolled back to the previous image and env. The site is back as it was; migrations stay (they're additive)."
}

remote "cp -p portfolio.env portfolio.env.prev"
[[ $FIRST == 1 ]] && remote "mv portfolio.env.next portfolio.env"
remote "docker compose up -d portfolio" >/dev/null 2>&1 || rollback "docker compose up failed"
ok "container restarted"

# ── 7. verify ───────────────────────────────────────────────────────────────
say "verifying (up to 2 min)"
# --resolve talks to Traefik on the box itself, so this checks the real nev.so route
CURL="curl -s --max-time 15 --resolve nev.so:443:127.0.0.1"
HEALTHY=0
for _ in $(seq 1 24); do
  sleep 5
  home="$(ssh "$HOST" "$CURL -o /dev/null -w '%{http_code}' https://nev.so/" || true)"
  [[ "$home" == "200" ]] || continue
  health="$(ssh "$HOST" "$CURL https://nev.so/api/health" || true)"
  if python3 -c '
import json, sys
checks = {c["name"]: c["status"] for c in json.loads(sys.argv[1]).get("checks", [])}
sys.exit(0 if checks.get("postgres") == "pass" and checks.get("workos") == "pass" else 1)
' "$health" 2>/dev/null; then HEALTHY=1; break; fi
done
[[ $HEALTHY == 1 ]] || rollback "homepage or health check never came good (last: home=$home)"
ok "homepage 200, database + WorkOS healthy"
for path in /info /work /projects /learn; do
  code="$(ssh "$HOST" "$CURL -o /dev/null -w '%{http_code}' https://nev.so$path" || true)"
  [[ "$code" == "200" ]] && ok "$path" || warn "$path returned $code"
done

# ── 8. cron ─────────────────────────────────────────────────────────────────
say "cron"
ssh "$HOST" "bash -s" <<'REMOTE'
set -e
S="$(grep -E '^CRON_SECRET=' ~/webstack/portfolio.env | tail -1 | cut -d= -f2- | tr -d '"')"
{
  crontab -l 2>/dev/null | grep -v '# portfolio-cron' || true
  echo "7 6 * * * curl -fsS -H 'Authorization: Bearer $S' https://nev.so/api/cron/sync-views >/dev/null 2>&1 # portfolio-cron"
  echo "17 7 * * * curl -fsS -H 'Authorization: Bearer $S' https://nev.so/api/cron/flush-watchtime >/dev/null 2>&1 # portfolio-cron"
  echo "23 * * * * curl -fsS -H 'Authorization: Bearer $S' https://nev.so/api/cron/expire-entitlements >/dev/null 2>&1 # portfolio-cron"
} | crontab -
REMOTE
ok "daily sync-views + flush-watchtime installed"

say "deployed $SHA to https://nev.so"
cat <<TXT
  Next: sign in at https://nev.so with your creator email; you'll land on your
  existing account (posts, admin). Then send a test event from the Stripe
  webhook page and check it shows 200.

  Roll back any time:
    ssh $HOST 'cd ~/$STACK && docker tag portfolio:previous $IMAGE && cp -p portfolio.env.prev portfolio.env && docker compose up -d portfolio'
TXT
