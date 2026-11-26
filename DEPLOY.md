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

## Every deploy

```bash
scripts/deploy-gg.sh
```

Builds, ships, restarts, prints the logs. Needs Docker Desktop running.
Roll back:

```bash
ssh gg 'docker tag portfolio:previous portfolio:prod && cd ~/webstack && docker compose up -d portfolio'
```

## First deploy of the WorkOS + Stripe release (one time)

1. **Fill the three placeholders** in the staged env file, then make it live:
   ```bash
   ssh gg
   cd ~/webstack && nano portfolio.env.next   # WORKOS_API_KEY, WORKOS_CLIENT_ID, STRIPE_WEBHOOK_SECRET
   mv portfolio.env.next portfolio.env        # backup: portfolio.env.bak-2026-11-27
   ```
2. **Dashboards**
   - WorkOS (Production): redirect URI `https://nev.so/callback`, sign-in
     endpoint `https://nev.so/auth/sign-in`, sign-out redirect `https://nev.so`,
     Google login enabled with production OAuth credentials.
   - Stripe (live): webhook `https://nev.so/api/stripe/webhook` (checkout,
     customer.subscription.*, invoice.*, payment_intent.succeeded,
     charge.refunded, charge.dispute.*); copy its signing secret into step 1.
     Save a Customer Portal config; turn on "limit customers to one subscription".
3. **Database** (additive only: 2 tables, 4 nullable columns, 1 index; reviewed
   against a copy of the prod schema). Back up, then apply:
   ```bash
   ssh gg 'cd ~/webstack && docker exec nevi-postgres pg_dump -U <db user> portfolio | gzip > portfolio-db-2026-11-27.sql.gz'
   ssh gg 'cd ~/webstack && docker exec -i nevi-postgres psql -U <db user> -d portfolio -v ON_ERROR_STOP=1 < migrations/2026-11-27-workos-stripe.sql'
   ```
4. **Deploy:** `scripts/deploy-gg.sh`
5. **Check:** `https://nev.so/api/health`, sign in once, then put your prod
   `user_` id in `CREATOR_WORKOS_ID` (portfolio.env) and run
   `ssh gg 'cd ~/webstack && docker compose up -d portfolio'` (env only, no rebuild).
   Send a Stripe test webhook; buy and refund one plan.
6. **Cron** (nothing calls it since Vercel): `crontab -e` on gg:
   ```
   7 6 * * * curl -fsS -H "Authorization: Bearer <CRON_SECRET>" https://nev.so/api/cron/sync-views >/dev/null
   ```
