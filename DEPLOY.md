# Deploying nev.so (GalaxyGate)

Prod is the `gg` box (2 CPU / 3.8 GB, x86_64). Coolify itself is dead; only its
Traefik proxy (`coolify-proxy`) still runs and routes `nev.so` to the
`portfolio` container. The stack is plain docker compose:

| What | Where |
| --- | --- |
| compose file | `gg:~/webstack/docker-compose.yml` (service `portfolio`, 384 MB limit) |
| env (source of truth) | `gg:~/webstack/portfolio.env` |
| database | `nevi-postgres` container, db `portfolio` |
| uploads | `minio` container (`S3_ENDPOINT=http://minio:9000`) |

The box can't build Next, so images are built on the Mac (`linux/amd64`) and
loaded over SSH. `NEXT_PUBLIC_*` values are baked in at build time; the deploy
script reads them from the server's `portfolio.env`, so editing that file and
redeploying is all it takes.

## Deploy

```bash
scripts/deploy-gg.sh
```

That's the whole thing, first deploy included. It checks ssh and Docker
(starting Docker Desktop if needed), asks for any missing secrets, backs up the
database and applies new `deploy/migrations/*.sql`, builds, ships, restarts,
checks the homepage and `/api/health` (database + WorkOS), **rolls back on its
own** if those fail, and installs the daily crons. ~12 minutes.

`scripts/deploy-gg.sh --check` runs the preflight and lists pending migrations
without changing anything.

### First deploy of the WorkOS + Stripe release

The script stops and asks for:

- confirmation that the WorkOS (Production) and Stripe (live) dashboards are set
  up; it prints exactly what to set
- `WORKOS_API_KEY`, `WORKOS_CLIENT_ID`, `STRIPE_WEBHOOK_SECRET` (typed hidden,
  written only to `gg:~/webstack/portfolio.env.next`)
- `CREATOR_EMAIL`: your first sign-in with that email takes over the existing
  creator account (posts, admin), so no `CREATOR_WORKOS_ID` dance is needed

After it finishes: sign in on nev.so, and send a test event from the Stripe
webhook page.

### Netvulo

nev.so and netvulo call each other, each with one credential:

| Variable | Used for |
|---|---|
| `INVENTORY_API_KEY` | What netvulo sends us (as `x-api-key`) on `/api/inventory/*` and `/api/directory/*`. Must equal netvulo's `PORTFOLIO_API_KEY`. If it is unset, those routes refuse everyone. |
| `NETVULO_SERVICE_TOKEN` | What we send netvulo to publish inventory events. Register nev.so as a service there and grant it `inventory_events` only. Unset means events are skipped. |
| `NETVULO_URL` | Netvulo's base URL, default `https://net.nev.so`. `NETVULO_API_URL` is still read as a fallback. |

`NETVULO_API_KEY` (netvulo's admin key) and `NETVULO_BROADCAST_URL` are no longer
read. Remove them from `portfolio.env` once this is deployed.

### Rolling back

Automatic if the post-deploy checks fail. By hand:

```bash
ssh gg 'cd ~/webstack && docker tag portfolio:previous portfolio:prod && cp -p portfolio.env.prev portfolio.env && docker compose up -d portfolio'
```

Migrations are additive and stay applied; the previous image runs fine on them.
Database backups land in `gg:~/webstack/backups/`.

### Adding a migration

Drop a `.sql` file in `deploy/migrations/` (no BEGIN/COMMIT; the script wraps
each file in a transaction and records it in the `deploy_migrations` table).
