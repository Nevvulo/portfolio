import { eq } from "drizzle-orm";
import { db } from "@/src/db";
import { stripeSubscriptions, users } from "@/src/db/schema";
import type { DiscordRole, SupporterBilling, SupporterStatus } from "@/types/supporter";
import { isSupporterPlan, resolveEntitlement } from "./plans";

type FounderNumber = SupporterStatus["founderNumber"];

/**
 * The user's SupporterStatus, built from Postgres (users row + their
 * stripe_subscriptions row). Postgres is the source of truth; the Redis copy
 * written by /api/supporter/sync is only a cache for other consumers.
 */
export async function getSupporterStatusFromDb(
  userId: number,
): Promise<{ status: SupporterStatus; syncedAt: Date | null } | null> {
  const user = await db.query.users.findFirst({ where: eq(users.id, userId) });
  if (!user) return null;
  const row = await db.query.stripeSubscriptions.findFirst({
    where: eq(stripeSubscriptions.userId, userId),
  });

  const status: SupporterStatus = {
    twitchSubTier: toTwitchTier(user.twitchSubTier),
    discordBooster: user.discordBooster ?? false,
    discordHighestRole: (user.discordHighestRole as DiscordRole | null) ?? null,
    discordUserId: user.discordId ?? undefined,
    clerkPlan: isSupporterPlan(user.clerkPlan) ? user.clerkPlan : null,
    clerkPlanStatus: toPlanStatus(user.clerkPlanStatus),
    founderNumber: toFounderNumber(user.founderNumber),
    lastSyncedAt: user.supporterSyncedAt?.toISOString() ?? null,
    billing: buildBilling(user.stripeCustomerId, row),
  };
  return { status, syncedAt: user.supporterSyncedAt };
}

function buildBilling(
  customerId: string | null,
  row: typeof stripeSubscriptions.$inferSelect | undefined,
): SupporterBilling {
  const entitlement = row
    ? resolveEntitlement({
        subscription: {
          status: row.status,
          plan: isSupporterPlan(row.plan) ? row.plan : null,
          currentPeriodEnd: row.currentPeriodEnd,
        },
        lifetimePlan: isSupporterPlan(row.lifetimePlan) ? row.lifetimePlan : null,
        manual: {
          plan: isSupporterPlan(row.manualPlan) ? row.manualPlan : null,
          until: row.manualPlanUntil,
        },
      })
    : null;

  const source = entitlement?.source ?? null;
  const period: SupporterBilling["period"] =
    source === "lifetime"
      ? "lifetime"
      : source === "subscription"
        ? row?.interval === "year"
          ? "annual"
          : row?.interval === "month"
            ? "month"
            : null
        : null;

  return {
    hasBillingAccount: !!customerId,
    subscriptionStatus: row?.status ?? "none",
    source,
    period,
    currentPeriodEnd: entitlement?.validUntil?.toISOString() ?? null,
    cancelAtPeriodEnd: source === "subscription" ? (row?.cancelAtPeriodEnd ?? false) : false,
    paymentMethod:
      row?.paymentMethodBrand || row?.paymentMethodLast4
        ? { brand: row.paymentMethodBrand, last4: row.paymentMethodLast4 }
        : null,
  };
}

function toTwitchTier(value: number | null): SupporterStatus["twitchSubTier"] {
  return value === 1 || value === 2 || value === 3 ? value : null;
}

function toPlanStatus(value: string | null): SupporterStatus["clerkPlanStatus"] {
  return value === "active" || value === "past_due" || value === "canceled" ? value : null;
}

function toFounderNumber(value: number | null): FounderNumber {
  return value && value >= 1 && value <= 10 ? (value as FounderNumber) : null;
}
