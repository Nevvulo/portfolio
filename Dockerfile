FROM node:22-alpine AS base
# pinned to the bun that wrote bun.lock: a newer bun rewrites it and
# --frozen-lockfile fails
RUN npm install -g bun@1.2.20

FROM base AS deps
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1

# NEXT_PUBLIC_* values are inlined into the bundle at BUILD time (client AND
# server code), so each one must reach this stage as a build arg. In Coolify,
# tick "Build Variable" on each of these. Changing one means a rebuild.
ARG NEXT_PUBLIC_URL
ARG NEXT_PUBLIC_WORKOS_REDIRECT_URI
ARG NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
ARG NEXT_PUBLIC_STRIPE_PRICE_SL1_MONTHLY
ARG NEXT_PUBLIC_STRIPE_PRICE_SL1_ANNUAL
ARG NEXT_PUBLIC_STRIPE_PRICE_SL1_LIFETIME
ARG NEXT_PUBLIC_STRIPE_PRICE_SL2_MONTHLY
ARG NEXT_PUBLIC_STRIPE_PRICE_SL2_ANNUAL
ARG NEXT_PUBLIC_STRIPE_PRICE_SL2_LIFETIME
ARG NEXT_PUBLIC_POSTHOG_KEY
ARG NEXT_PUBLIC_POSTHOG_HOST
ARG NEXT_PUBLIC_NETVULO_WS_URL
ARG NEXT_PUBLIC_CALENDLY_URL
ARG NEXT_PUBLIC_CONSULTANCY_HEADLINE

# Server-side vars needed while prerendering pages at build time (DB reads)
ARG DATABASE_URL
# Next's build needs more heap than Node's default
ARG NODE_OPTIONS

ENV DB_POOL_MAX=2
RUN bun run build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1
RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 nextjs
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/public ./public
RUN mkdir -p .next/cache && chown -R nextjs:nodejs .next
USER nextjs
EXPOSE 3000
ENV PORT=3000 HOSTNAME="0.0.0.0"
CMD ["node", "server.js"]
