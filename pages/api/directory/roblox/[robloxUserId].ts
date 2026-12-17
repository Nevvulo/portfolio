import { desc, eq, sql } from "drizzle-orm";
import type { NextApiRequest, NextApiResponse } from "next";
import { db } from "@/src/db";
import { users } from "@/src/db/schema";
import { hasSharedKey } from "@/src/lib/auth/shared-key";

/**
 * Directory lookup for netvulo: which nev.so user linked this Roblox account,
 * and what tier are they on. Roblox game servers ask netvulo, netvulo asks here.
 *
 * Server-to-server only, authenticated with INVENTORY_API_KEY (the key netvulo
 * already holds for the inventory routes). Returns the minimum netvulo needs:
 * no email, no Stripe ids.
 */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  if (!hasSharedKey(req.headers, "x-api-key", "INVENTORY_API_KEY")) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  const { robloxUserId } = req.query;
  if (typeof robloxUserId !== "string" || !/^\d{1,20}$/.test(robloxUserId)) {
    return res.status(400).json({ error: "Invalid Roblox user id" });
  }

  try {
    // roblox_user_id is not unique, so pick deterministically: the most recently verified link.
    const [user] = await db
      .select({
        workosId: users.workosId,
        clerkId: users.clerkId,
        robloxUsername: users.robloxUsername,
        tier: users.tier,
        tierValidUntil: users.tierValidUntil,
        isBanned: users.isBanned,
      })
      .from(users)
      .where(eq(users.robloxUserId, robloxUserId))
      .orderBy(sql`${users.robloxVerifiedAt} desc nulls last`, desc(users.id))
      .limit(1);

    const userId = user?.workosId ?? user?.clerkId;
    if (!user || !userId) {
      return res.status(404).json({ error: "Not linked" });
    }

    return res.status(200).json({
      user_id: userId,
      roblox_username: user.robloxUsername ?? null,
      tier: effectiveTier(user),
    });
  } catch (error) {
    console.error("[directory/roblox] Error:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
}

/** A lapsed or banned supporter is free, even if the expiry cron has not run yet. */
function effectiveTier(user: {
  tier: string;
  tierValidUntil: Date | null;
  isBanned: boolean | null;
}): "free" | "tier1" | "tier2" {
  if (user.isBanned) return "free";
  if (user.tierValidUntil && user.tierValidUntil.getTime() < Date.now()) return "free";
  return user.tier === "tier1" || user.tier === "tier2" ? user.tier : "free";
}
