import { eq } from "drizzle-orm";
import type { NextApiRequest, NextApiResponse } from "next";
import { db } from "@/src/db";
import { getCurrentUserApi } from "@/src/db/api-auth";
import { users } from "@/src/db/schema";
import { getSupporterStatusFromDb } from "@/src/lib/stripe/status";
import { recomputeUserEntitlement, syncStripeDataToDb } from "@/src/lib/stripe/sync";
import { grantFounderStatus } from "../../../lib/founder";
import { setSupporterStatus } from "../../../lib/redis";
import type { DiscordRole, SupporterStatus } from "../../../types/supporter";
import { checkBoosterStatus, getMemberHighestRole } from "../../../utils/discord-member";
import {
  checkUserSubscription,
  getTwitchAccessToken,
  TWITCH_CLIENT_ID,
} from "../../../utils/twitch";

/**
 * POST → { success, status }. Re-syncs everything that feeds the supporter
 * badges for the signed-in user:
 *  - paid plan: syncStripeDataToDb (Stripe is the source of truth; a manual
 *    grant lives on stripe_subscriptions.manual_plan)
 *  - Twitch sub, Discord booster / highest role, from the ids on the users row
 *  - founder slot for active paid supporters
 * Also called by /support/thanks right after checkout, since the webhook can
 * land after the redirect.
 */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const user = await getCurrentUserApi(req);
  if (!user) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  try {
    // Paid plan
    let plan: SupporterStatus["clerkPlan"] = null;
    let planStatus: SupporterStatus["clerkPlanStatus"] = null;
    try {
      const entitlement = user.stripeCustomerId
        ? ((await syncStripeDataToDb(user.stripeCustomerId))?.entitlement ??
          (await recomputeUserEntitlement(user.id)))
        : await recomputeUserEntitlement(user.id);
      plan = entitlement.plan;
      planStatus = entitlement.planStatus;
    } catch (error) {
      console.error("[supporter/sync] Stripe sync failed:", error);
      // Fall back to what is already stored rather than wiping it
      plan =
        user.clerkPlan === "super_legend" || user.clerkPlan === "super_legend_2"
          ? user.clerkPlan
          : null;
      planStatus =
        user.clerkPlanStatus === "active" ||
        user.clerkPlanStatus === "past_due" ||
        user.clerkPlanStatus === "canceled"
          ? user.clerkPlanStatus
          : null;
    }

    // Connected accounts now come from the users row, not Clerk externalAccounts
    const discordUserId = user.discordId ?? undefined;
    const updates: Partial<typeof users.$inferInsert> = { supporterSyncedAt: new Date() };

    let twitchSubTier: SupporterStatus["twitchSubTier"] = null;
    let twitchUserId: string | undefined;
    if (user.twitchUsername) {
      try {
        twitchUserId = (await resolveTwitchUserId(user.twitchUsername)) ?? undefined;
        if (twitchUserId) {
          const sub = await checkUserSubscription(twitchUserId);
          twitchSubTier = sub.tier;
          updates.twitchSubTier = sub.tier;
        }
      } catch (error) {
        console.error("[supporter/sync] Failed to check Twitch subscription:", error);
      }
    } else {
      updates.twitchSubTier = null;
    }

    let discordBooster = false;
    let discordHighestRole: DiscordRole | null = null;
    if (discordUserId) {
      try {
        const boost = await checkBoosterStatus(discordUserId);
        discordBooster = boost.isBooster;
        const highestRole = await getMemberHighestRole(discordUserId);
        if (highestRole) {
          discordHighestRole = {
            id: highestRole.id,
            name: highestRole.name,
            color: highestRole.color,
            position: highestRole.position,
          };
        }
        updates.discordBooster = discordBooster;
        updates.discordHighestRole = discordHighestRole;
      } catch (error) {
        console.error("[supporter/sync] Failed to check Discord status:", error);
      }
    } else {
      updates.discordBooster = false;
      updates.discordHighestRole = null;
    }

    // Founder slot for active paid supporters (permanent once claimed)
    let founderNumber = toFounderNumber(user.founderNumber);
    if (!founderNumber && plan && planStatus === "active") {
      try {
        const founderResult = await grantFounderStatus(supporterKeyFor(user));
        if (founderResult.success && founderResult.founderNumber) {
          founderNumber = founderResult.founderNumber;
          updates.founderNumber = founderNumber;
        }
      } catch (error) {
        console.error("[supporter/sync] Failed to grant founder status:", error);
      }
    }

    await db.update(users).set(updates).where(eq(users.id, user.id));

    const fromDb = await getSupporterStatusFromDb(user.id);
    const supporterStatus: SupporterStatus = {
      ...(fromDb?.status ?? {
        twitchSubTier,
        discordBooster,
        discordHighestRole,
        discordUserId,
        clerkPlan: plan,
        clerkPlanStatus: planStatus,
        founderNumber,
        lastSyncedAt: new Date().toISOString(),
      }),
      twitchUserId,
    };

    // Redis cache for other consumers (Discord bot, Discord → user mapping)
    try {
      await setSupporterStatus(supporterKeyFor(user), supporterStatus);
    } catch (error) {
      console.error("[supporter/sync] Failed to cache status in Redis:", error);
    }

    return res.status(200).json({ success: true, status: supporterStatus });
  } catch (error) {
    console.error("[supporter/sync] Failed to sync:", error);
    return res.status(500).json({ error: "Failed to sync supporter status" });
  }
}

/**
 * Key for the Redis supporter hash and founder slots, which predate WorkOS and
 * were keyed by Clerk id. New accounts key by WorkOS id.
 */
function supporterKeyFor(user: { id: number; workosId: string | null; clerkId: string | null }) {
  return user.workosId ?? user.clerkId ?? `user_${user.id}`;
}

function toFounderNumber(value: number | null): SupporterStatus["founderNumber"] {
  return value && value >= 1 && value <= 10 ? (value as SupporterStatus["founderNumber"]) : null;
}

/** Twitch login → user id via Helix (the subscription check needs the id) */
async function resolveTwitchUserId(login: string): Promise<string | null> {
  if (!TWITCH_CLIENT_ID) return null;
  const token = await getTwitchAccessToken();
  if (!token) return null;
  const response = await fetch(
    `https://api.twitch.tv/helix/users?login=${encodeURIComponent(login.toLowerCase())}`,
    { headers: { "Client-ID": TWITCH_CLIENT_ID, Authorization: `Bearer ${token}` } },
  );
  if (!response.ok) return null;
  const data = (await response.json()) as { data?: Array<{ id: string }> };
  return data.data?.[0]?.id ?? null;
}
