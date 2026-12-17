/**
 * Pure plan / price / tier logic for Stripe billing. No Stripe client, no DB:
 * everything here takes its inputs (including env) as arguments so it can be
 * unit tested with `bun test`.
 */

export const SUPPORTER_PLANS = ["super_legend", "super_legend_2"] as const;
export type SupporterPlan = (typeof SUPPORTER_PLANS)[number];
export type BillingPeriod = "month" | "annual" | "lifetime";
export type UserTier = "free" | "tier1" | "tier2";
/** Legacy `users.clerkPlanStatus` values, still read across the app */
export type PlanStatus = "active" | "past_due" | "canceled";

type Env = Record<string, string | undefined>;

export function isSupporterPlan(value: unknown): value is SupporterPlan {
  return value === "super_legend" || value === "super_legend_2";
}

/** Env var per plan + period. These are the only prices checkout will sell. */
const PRICE_ENV_KEYS: Record<SupporterPlan, Record<BillingPeriod, string>> = {
  super_legend: {
    month: "NEXT_PUBLIC_STRIPE_PRICE_SL1_MONTHLY",
    annual: "NEXT_PUBLIC_STRIPE_PRICE_SL1_ANNUAL",
    lifetime: "NEXT_PUBLIC_STRIPE_PRICE_SL1_LIFETIME",
  },
  super_legend_2: {
    month: "NEXT_PUBLIC_STRIPE_PRICE_SL2_MONTHLY",
    annual: "NEXT_PUBLIC_STRIPE_PRICE_SL2_ANNUAL",
    lifetime: "NEXT_PUBLIC_STRIPE_PRICE_SL2_LIFETIME",
  },
};

export interface ConfiguredPrice {
  priceId: string;
  plan: SupporterPlan;
  period: BillingPeriod;
}

/** Every configured price id, from the NEXT_PUBLIC_STRIPE_PRICE_* env vars */
export function getConfiguredPrices(env: Env = process.env): ConfiguredPrice[] {
  const prices: ConfiguredPrice[] = [];
  for (const plan of SUPPORTER_PLANS) {
    for (const period of Object.keys(PRICE_ENV_KEYS[plan]) as BillingPeriod[]) {
      const priceId = env[PRICE_ENV_KEYS[plan][period]]?.trim();
      if (priceId) prices.push({ priceId, plan, period });
    }
  }
  return prices;
}

/** The configured price for an id, or null when it is not on the allowlist */
export function findAllowedPrice(priceId: unknown, env: Env = process.env): ConfiguredPrice | null {
  if (typeof priceId !== "string" || !priceId.startsWith("price_")) return null;
  return getConfiguredPrices(env).find((p) => p.priceId === priceId) ?? null;
}

/** Parses STRIPE_PRODUCT_MAPPING ("prod_a=super_legend,prod_b=super_legend_2") */
export function parseProductMapping(raw: string | undefined): Map<string, SupporterPlan> {
  const map = new Map<string, SupporterPlan>();
  if (!raw) return map;
  for (const entry of raw.split(",")) {
    const [productId, plan] = entry.split("=").map((s) => s.trim());
    if (productId && isSupporterPlan(plan)) map.set(productId, plan);
  }
  return map;
}

/**
 * Which plan a Stripe price belongs to. Checked in order: the configured
 * price ids, STRIPE_PRODUCT_MAPPING by product, then `plan_tier` metadata on
 * the price or product (set in the Stripe dashboard).
 */
export function planFromPrice(
  price: {
    priceId?: string | null;
    productId?: string | null;
    priceMetadata?: Record<string, string> | null;
    productMetadata?: Record<string, string> | null;
  },
  env: Env = process.env,
): SupporterPlan | null {
  if (price.priceId) {
    const configured = getConfiguredPrices(env).find((p) => p.priceId === price.priceId);
    if (configured) return configured.plan;
  }
  if (price.productId) {
    const mapped = parseProductMapping(env.STRIPE_PRODUCT_MAPPING).get(price.productId);
    if (mapped) return mapped;
  }
  const fromMeta = price.priceMetadata?.plan_tier ?? price.productMetadata?.plan_tier;
  return isSupporterPlan(fromMeta) ? fromMeta : null;
}

/** super_legend → tier1, super_legend_2 → tier2 (as hooks/useTierAccess.ts and pages/api/learn/bento.ts) */
export function planToTier(plan: SupporterPlan | null | undefined): UserTier {
  if (plan === "super_legend_2") return "tier2";
  if (plan === "super_legend") return "tier1";
  return "free";
}

const PLAN_RANK: Record<SupporterPlan, number> = { super_legend: 1, super_legend_2: 2 };

export function higherPlan(
  a: SupporterPlan | null | undefined,
  b: SupporterPlan | null | undefined,
): SupporterPlan | null {
  if (!a) return b ?? null;
  if (!b) return a;
  return PLAN_RANK[b] > PLAN_RANK[a] ? b : a;
}

/**
 * Stripe subscription statuses that keep the perks on. past_due is Stripe's
 * dunning window (it is still retrying the card), so access stays until Stripe
 * gives up and moves the subscription to canceled/unpaid.
 */
const ENTITLED_STATUSES = new Set(["active", "trialing", "past_due"]);

export function subscriptionGrantsAccess(status: string | null | undefined): boolean {
  return !!status && ENTITLED_STATUSES.has(status);
}

/** Stripe subscription status → legacy users.clerkPlanStatus */
export function toPlanStatus(status: string | null | undefined): PlanStatus | null {
  if (!status || status === "none") return null;
  if (status === "active" || status === "trialing") return "active";
  if (status === "past_due") return "past_due";
  // canceled, unpaid, incomplete, incomplete_expired, paused
  return "canceled";
}

export interface EntitlementInput {
  subscription: {
    status: string;
    plan: SupporterPlan | null;
    currentPeriodEnd: Date | null;
  } | null;
  lifetimePlan: SupporterPlan | null;
  manual: { plan: SupporterPlan | null; until: Date | null } | null;
  now?: Date;
}

export interface Entitlement {
  /** Written to users.clerkPlan */
  plan: SupporterPlan | null;
  /** Written to users.clerkPlanStatus */
  planStatus: PlanStatus | null;
  /** Written to users.tier */
  tier: UserTier;
  /** Written to users.tierValidUntil; null = no expiry (lifetime) or free */
  validUntil: Date | null;
  source: "subscription" | "lifetime" | "manual" | null;
}

/**
 * Combine the customer's subscription, lifetime purchase and any manual grant
 * into one entitlement. The highest plan wins; on a tie a non-expiring grant
 * (lifetime, open-ended manual) beats a subscription.
 */
export function resolveEntitlement(input: EntitlementInput): Entitlement {
  const now = input.now ?? new Date();
  type Candidate = { plan: SupporterPlan; until: Date | null; source: Entitlement["source"] };
  const candidates: Candidate[] = [];

  if (input.lifetimePlan) {
    candidates.push({ plan: input.lifetimePlan, until: null, source: "lifetime" });
  }
  if (input.manual?.plan && (!input.manual.until || input.manual.until > now)) {
    candidates.push({ plan: input.manual.plan, until: input.manual.until, source: "manual" });
  }
  const sub = input.subscription;
  if (sub?.plan && subscriptionGrantsAccess(sub.status)) {
    candidates.push({ plan: sub.plan, until: sub.currentPeriodEnd, source: "subscription" });
  }

  candidates.sort((a, b) => {
    const rank = PLAN_RANK[b.plan] - PLAN_RANK[a.plan];
    if (rank !== 0) return rank;
    if (a.until === null) return -1;
    if (b.until === null) return 1;
    return b.until.getTime() - a.until.getTime();
  });
  const best = candidates[0];

  if (!best) {
    // Lapsed subscriber: keep the plan name so the UI can say "canceled"
    const lapsedStatus = sub?.plan ? toPlanStatus(sub.status) : null;
    return {
      plan: sub?.plan && lapsedStatus ? sub.plan : null,
      planStatus: lapsedStatus,
      tier: "free",
      validUntil: null,
      source: null,
    };
  }

  return {
    plan: best.plan,
    // a "subscription" candidate is only ever pushed when `sub` is set
    planStatus: best.source === "subscription" && sub ? toPlanStatus(sub.status) : "active",
    tier: planToTier(best.plan),
    validUntil: best.until,
    source: best.source,
  };
}
