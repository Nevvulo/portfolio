<p align="center">
  <a href="https://nev.so">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="public/brand/nevulo-lockup.svg">
      <img alt="Nevulo" src="public/brand/nevulo-lockup-ink.svg" width="420">
    </picture>
  </a>
</p>

<h3 align="center">the home for all things nevulo</h3>

<p align="center">
  <a href="https://nev.so"><b>nev.so</b></a> ·
  <a href="https://nev.so/learn">learn</a> ·
  <a href="https://nev.so/work">work</a> ·
  <a href="https://nev.so/games">games</a> ·
  <a href="https://nev.so/support">support</a>
</p>

---

This is **portfolio v3**, the code behind [nev.so](https://nev.so). It started life as a portfolio and kept going: there's a blog with tutorials and videos, a project timeline, a games hub, member profiles, a supporter tier with real perks, a members-only vault, and a live link into the wider Nevulo network through Netvulo.

It's all one Next.js app, open for you to read, borrow from and run yourself.

## What's inside

- **Learn** is the blog. MDX-ish articles and videos with reactions, highlights, threaded comments, reading XP, AI-disclosure labels, full-text search and "read next" recommendations.
- **Work and projects** are an animated timeline of everything shipped, with a 3D year wheel because why not.
- **Games** collects the Roblox titles (hi GolfQuest) with live player counts.
- **Members** sign in with WorkOS, earn XP and levels, get a public profile at `/u/<username>`, and can link Discord, Twitch, Roblox and Fluxer.
- **Super Legend** is the supporter tier, billed through Stripe (monthly, annual or lifetime). It unlocks gated posts, the vault, inventory drops and lootboxes, Discord roles and perks inside Netvulo-connected services.
- **Admin and editor** are built in for the creator: a rich-text editor (Tiptap), content moderation, inventory management, and settings for YouTube and Discord syncing.
- **Consultancy** is the homepage pitch with an enquiry form and Cal.com booking.

## Stack

| | |
| --- | --- |
| Framework | [Next.js 16](https://nextjs.org) (App Router and Pages Router side by side), React 19, TypeScript |
| Styling | styled-components, Tailwind CSS 4, Framer Motion, three.js via React Three Fiber |
| Data | PostgreSQL with [Drizzle ORM](https://orm.drizzle.team) |
| Auth | [WorkOS AuthKit](https://workos.com) |
| Payments | [Stripe](https://stripe.com) Checkout, Billing Portal and webhooks |
| Storage | any S3-compatible bucket (MinIO in production) |
| Extras | Upstash Redis, Vector and Search, PostHog, OpenAI moderation, Discord, YouTube and Twitch APIs |
| Tooling | [Bun](https://bun.sh) for installs, scripts and tests, [Biome](https://biomejs.dev) for lint and format, Docker for deploys |

Every integration is optional. Leave its env vars blank and that feature quietly switches off, so the only hard requirement is a Postgres database.

## Running it locally

You'll need **Bun 1.2.x** (the lockfile is pinned to 1.2.20, newer Bun rewrites it), **Node 22** and **Postgres 16** (or Docker).

```bash
# 1. a database (skip if you already have Postgres)
docker run -d --name nevso-db -p 5432:5432 \
  -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=nevso postgres:16

# 2. install and configure
bun install
cp .env.example .env.local     # DATABASE_URL is the only must-have

# 3. create the tables and seed some demo content
bun run db:push
bun run db:seed

# 4. go
bun dev
```

Open [localhost:3000](http://localhost:3000). The seed gives you a creator account, a few projects, a game, two posts (one public, one members-only) and an inventory item.

To get into `/admin`, set up WorkOS (`WORKOS_CLIENT_ID`, `WORKOS_COOKIE_PASSWORD`, `NEXT_PUBLIC_WORKOS_REDIRECT_URI`) and put your email in `CREATOR_EMAIL`. Your first sign-in with that email claims the seeded creator account and everything it owns.

### Scripts

| Command | What it does |
| --- | --- |
| `bun dev` | dev server with Turbopack |
| `bun run build` / `bun start` | production build and server |
| `bun run db:push` | sync `src/db/schema.ts` to the database |
| `bun run db:seed` | demo content, safe to re-run ([scripts/seed.ts](scripts/seed.ts)) |
| `bun run db:studio` | browse the database with Drizzle Studio |
| `bun run db:generate` | generate SQL migrations from schema changes |
| `bun test` | unit and component tests (Bun + happy-dom) |
| `bun run type-check` | `tsc --noEmit` |
| `bun run lint` / `bun run format` | Biome, with fixes applied |
| `bun run ci` | type-check, lint, format check and tests in one go |
| `bun run brand` | rebuild the brand kit in `public/brand` from source |

### Where things live

```
app/            App Router pages (home, learn, work, projects, auth) and route handlers
pages/          Pages Router pages and most of the API (pages/api)
components/     UI, grouped by feature
src/db/         Drizzle schema, queries, server actions and their client RPC wrappers
src/lib/        auth (WorkOS sessions, shared keys), Netvulo, Stripe, storage
lib/            shared utilities (Redis, search, recommendations, SEO)
constants/      site copy and config that isn't in the database
deploy/         SQL migrations applied on deploy
scripts/        seed, brand kit and deploy scripts
proxy.ts        request proxy (Next 16's middleware): AuthKit session refresh and route gating
```

## The Nevulo ecosystem

nev.so is the public face of a few projects that share data and talk to each other.

### nevadmin, the CMS

*Private for now, coming soon.*

nevadmin is a SvelteKit admin panel that edits nev.so's content directly. It connects to the **same Postgres database and S3 bucket**, so there's no sync step and no API in between. Write a post, upload a cover, publish, and it's live on nev.so. It handles the heavier editing (every column of every content type, uploads, previews) plus supporter management and dashboards for the Nevi bot.

You don't need it to run nev.so. The built-in `/admin` and `/editor` pages cover day-to-day content, and since nevadmin only needs the database, anything that writes to the schema in [`src/db/schema.ts`](src/db/schema.ts) works as a CMS.

### Netvulo, the network

*Private for now, open source soon.*

Netvulo is the realtime backbone of the Nevulo network, a Rust service that connects the website, the Nevi Discord bot and the games. nev.so doesn't depend on Netvulo's internals, it only talks to a small `/api/v1` contract, so any Netvulo-compatible server works as a drop-in replacement.

Point nev.so at your instance with:

```bash
NETVULO_URL=https://net.example.com   # defaults to https://net.nev.so
NETVULO_SERVICE_TOKEN=...             # nev.so's service token, scoped to inventory_events
INVENTORY_API_KEY=...                 # the key Netvulo sends back (its PORTFOLIO_API_KEY)
```

**Outbound (nev.so calls Netvulo)**

| nev.so route | Netvulo endpoint | Purpose |
| --- | --- | --- |
| `GET /api/netvulo/services` | `GET /api/v1/services/super-legend` | Lists services offering supporter perks, as `[{ name, slug, description, icon_url }]`. Public, cached for 5 minutes. |
| `POST /api/netvulo/broadcast` | `POST /api/v1/events/inventory` | Relays inventory events (`INVENTORY_ITEM_GRANTED`, `LOOTBOX_DELIVERED`, `LOOTBOX_OPENED`, `TIER_ITEM_CLAIMED`, `ITEM_USED`) for realtime fan-out. Sends `{ event_type, data }` with `Authorization: Bearer $NETVULO_SERVICE_TOKEN`. |

Account linking (`POST /api/netvulo/assert-link`) is answered by nev.so itself. It already knows which Roblox, Discord and Fluxer accounts a member has linked, so no user ids leave the server.

**Inbound (Netvulo calls nev.so)**

Netvulo is a client of nev.so too, authenticated with `x-api-key: $INVENTORY_API_KEY`. These routes reject every request while that variable is unset.

| Route | Purpose |
| --- | --- |
| `POST /api/inventory/grant`, `POST /api/inventory/lootbox/deliver` | grant items and lootboxes |
| `GET /api/inventory/items`, `GET /api/inventory/items/{slug}`, `GET /api/inventory/user/{id}` | read the catalogue and a member's inventory |
| `GET /api/directory/roblox/{robloxUserId}` | which member linked this Roblox account, and their tier, for in-game perks |

## Deploying

The repo ships a multi-stage [`Dockerfile`](Dockerfile) that builds a standalone Next.js server. `NEXT_PUBLIC_*` values are baked in at build time, so pass them as build args. Production runs on a single box behind Traefik with Postgres and MinIO alongside, and [`DEPLOY.md`](DEPLOY.md) has the full runbook, including the one-command deploy script with automatic rollback.

Scheduled jobs are plain HTTP calls with `Authorization: Bearer $CRON_SECRET`.

- `GET /api/cron/sync-views` runs daily and rolls view counts up onto posts.
- `GET /api/cron/expire-entitlements` runs hourly and ends lapsed supporter overrides.

## Security

Found a vulnerability? Please don't open a public issue. Email [blake@nev.so](mailto:blake@nev.so) and I'll get back to you quickly.

---

<p align="center">made with way too much love by <a href="https://nev.so">nevulo</a> in australia 🇦🇺</p>
