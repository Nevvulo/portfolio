import { describe, expect, test } from "bun:test";
import {
  findAllowedPrice,
  getConfiguredPrices,
  parseProductMapping,
  planFromPrice,
  planToTier,
  resolveEntitlement,
  toPlanStatus,
} from "./plans";

const env = {
  NEXT_PUBLIC_STRIPE_PRICE_SL1_MONTHLY: "price_sl1_m",
  NEXT_PUBLIC_STRIPE_PRICE_SL1_ANNUAL: "price_sl1_y",
  NEXT_PUBLIC_STRIPE_PRICE_SL1_LIFETIME: "price_sl1_l",
  NEXT_PUBLIC_STRIPE_PRICE_SL2_MONTHLY: "price_sl2_m",
  NEXT_PUBLIC_STRIPE_PRICE_SL2_ANNUAL: "",
  STRIPE_PRODUCT_MAPPING: "prod_a=super_legend, prod_b=super_legend_2,prod_c=bogus",
};

const future = new Date("2100-01-01");
const past = new Date("2000-01-01");

describe("price allowlist", () => {
  test("lists only configured prices", () => {
    expect(getConfiguredPrices(env).map((p) => p.priceId)).toEqual([
      "price_sl1_m",
      "price_sl1_y",
      "price_sl1_l",
      "price_sl2_m",
    ]);
  });

  test("accepts configured ids with plan and period", () => {
    expect(findAllowedPrice("price_sl1_l", env)).toEqual({
      priceId: "price_sl1_l",
      plan: "super_legend",
      period: "lifetime",
    });
    expect(findAllowedPrice("price_sl2_m", env)?.plan).toBe("super_legend_2");
  });

  test("rejects unknown, malformed and empty ids", () => {
    expect(findAllowedPrice("price_someone_elses", env)).toBeNull();
    expect(findAllowedPrice("", env)).toBeNull();
    expect(findAllowedPrice(undefined, env)).toBeNull();
    expect(findAllowedPrice({ id: "price_sl1_m" }, env)).toBeNull();
  });
});

describe("plan mapping", () => {
  test("parses product mapping and drops unknown plans", () => {
    const map = parseProductMapping(env.STRIPE_PRODUCT_MAPPING);
    expect(map.get("prod_a")).toBe("super_legend");
    expect(map.get("prod_b")).toBe("super_legend_2");
    expect(map.has("prod_c")).toBe(false);
  });

  test("price id, then product mapping, then metadata", () => {
    expect(planFromPrice({ priceId: "price_sl2_m" }, env)).toBe("super_legend_2");
    expect(planFromPrice({ priceId: "price_x", productId: "prod_a" }, env)).toBe("super_legend");
    expect(
      planFromPrice({ priceId: "price_x", priceMetadata: { plan_tier: "super_legend_2" } }, env),
    ).toBe("super_legend_2");
    expect(planFromPrice({ priceId: "price_x" }, env)).toBeNull();
  });

  test("plan → tier", () => {
    expect(planToTier("super_legend")).toBe("tier1");
    expect(planToTier("super_legend_2")).toBe("tier2");
    expect(planToTier(null)).toBe("free");
  });

  test("Stripe status → legacy plan status", () => {
    expect(toPlanStatus("active")).toBe("active");
    expect(toPlanStatus("trialing")).toBe("active");
    expect(toPlanStatus("past_due")).toBe("past_due");
    expect(toPlanStatus("unpaid")).toBe("canceled");
    expect(toPlanStatus("none")).toBeNull();
  });
});

describe("resolveEntitlement", () => {
  test("no billing at all is free", () => {
    expect(resolveEntitlement({ subscription: null, lifetimePlan: null, manual: null })).toEqual({
      plan: null,
      planStatus: null,
      tier: "free",
      validUntil: null,
      source: null,
    });
  });

  test("active subscription grants its tier until period end", () => {
    const e = resolveEntitlement({
      subscription: { status: "active", plan: "super_legend_2", currentPeriodEnd: future },
      lifetimePlan: null,
      manual: null,
    });
    expect(e).toMatchObject({ plan: "super_legend_2", planStatus: "active", tier: "tier2" });
    expect(e.validUntil).toEqual(future);
  });

  test("past_due keeps access but reports past_due", () => {
    const e = resolveEntitlement({
      subscription: { status: "past_due", plan: "super_legend", currentPeriodEnd: future },
      lifetimePlan: null,
      manual: null,
    });
    expect(e).toMatchObject({ tier: "tier1", planStatus: "past_due" });
  });

  test("canceled subscription is free but keeps the plan name", () => {
    const e = resolveEntitlement({
      subscription: { status: "canceled", plan: "super_legend", currentPeriodEnd: past },
      lifetimePlan: null,
      manual: null,
    });
    expect(e).toMatchObject({ plan: "super_legend", planStatus: "canceled", tier: "free" });
  });

  test("lifetime is active with no expiry", () => {
    const e = resolveEntitlement({
      subscription: null,
      lifetimePlan: "super_legend",
      manual: null,
    });
    expect(e).toMatchObject({
      tier: "tier1",
      planStatus: "active",
      validUntil: null,
      source: "lifetime",
    });
  });

  test("highest plan wins across sources", () => {
    const e = resolveEntitlement({
      subscription: { status: "active", plan: "super_legend_2", currentPeriodEnd: future },
      lifetimePlan: "super_legend",
      manual: null,
    });
    expect(e).toMatchObject({ plan: "super_legend_2", source: "subscription" });
  });

  test("on a tie lifetime beats a subscription", () => {
    const e = resolveEntitlement({
      subscription: { status: "active", plan: "super_legend", currentPeriodEnd: future },
      lifetimePlan: "super_legend",
      manual: null,
    });
    expect(e.source).toBe("lifetime");
  });

  test("manual grant applies until it expires", () => {
    const live = resolveEntitlement({
      subscription: null,
      lifetimePlan: null,
      manual: { plan: "super_legend_2", until: future },
    });
    expect(live).toMatchObject({ tier: "tier2", source: "manual", validUntil: future });

    const expired = resolveEntitlement({
      subscription: null,
      lifetimePlan: null,
      manual: { plan: "super_legend_2", until: past },
    });
    expect(expired.tier).toBe("free");
  });
});
