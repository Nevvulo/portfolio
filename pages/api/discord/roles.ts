import { eq } from "drizzle-orm";
import type { NextApiRequest, NextApiResponse } from "next";
import { db } from "@/src/db";
import { users } from "@/src/db/schema";
import { getAuth } from "@/src/lib/auth/server";
import { PLANS } from "../../../lib/clerk";

const DISCORD_API = "https://discord.com/api/v10";
const BOT_TOKEN = process.env.DISCORD_BOT_TOKEN;
const GUILD_ID = process.env.DISCORD_GUILD_ID;

// A plan whose role env var is unset maps to undefined, so no role is added for it.
const PLAN_TO_ROLE: Record<string, string | undefined> = {
  [PLANS.SUPER_LEGEND]: process.env.DISCORD_ROLE_SUPER_LEGEND,
  [PLANS.SUPER_LEGEND_2]: process.env.DISCORD_ROLE_SUPER_LEGEND_2,
};

// All supporter roles (for removal when subscription ends); unset ones are skipped.
const ALL_SUPPORTER_ROLES = [
  process.env.DISCORD_ROLE_SUPER_LEGEND,
  process.env.DISCORD_ROLE_SUPER_LEGEND_2,
].filter((roleId): roleId is string => Boolean(roleId));

/** Discord id and active plan come from the `users` row (Discord is no longer a login provider). */
async function getLinkedDiscord(workosId: string) {
  const user = await db.query.users.findFirst({
    where: eq(users.workosId, workosId),
    columns: { discordId: true, clerkPlan: true, clerkPlanStatus: true },
  });
  if (!user) return { discordUserId: null, activePlanId: null };
  return {
    discordUserId: user.discordId ?? null,
    activePlanId: user.clerkPlanStatus === "active" ? (user.clerkPlan ?? null) : null,
  };
}

async function addRole(discordUserId: string, roleId: string): Promise<boolean> {
  const url = `${DISCORD_API}/guilds/${GUILD_ID}/members/${discordUserId}/roles/${roleId}`;
  console.log(`[Discord] Adding role: PUT ${url}`);

  const res = await fetch(url, {
    method: "PUT",
    headers: {
      Authorization: `Bot ${BOT_TOKEN}`,
      "Content-Type": "application/json",
    },
  });

  const text = await res.text();
  console.log(`[Discord] Add role response: ${res.status} ${res.statusText}`, text || "(empty)");

  return res.ok;
}

async function removeRole(discordUserId: string, roleId: string): Promise<boolean> {
  const url = `${DISCORD_API}/guilds/${GUILD_ID}/members/${discordUserId}/roles/${roleId}`;
  console.log(`[Discord] Removing role: DELETE ${url}`);

  const res = await fetch(url, {
    method: "DELETE",
    headers: {
      Authorization: `Bot ${BOT_TOKEN}`,
    },
  });

  const text = await res.text();
  console.log(`[Discord] Remove role response: ${res.status} ${res.statusText}`, text || "(empty)");

  return res.ok;
}

export async function syncDiscordRoles(
  workosId: string,
): Promise<{ success: boolean; error?: string }> {
  const { discordUserId, activePlanId } = await getLinkedDiscord(workosId);
  console.log(
    `[syncDiscordRoles] user: ${workosId}, planId: ${activePlanId}, discord: ${discordUserId}`,
  );

  if (!discordUserId) {
    return { success: false, error: "No Discord account linked" };
  }

  // Remove all supporter roles first
  for (const roleId of ALL_SUPPORTER_ROLES) {
    await removeRole(discordUserId, roleId);
  }

  // Add the role for their current plan (if any)
  const roleId = activePlanId ? PLAN_TO_ROLE[activePlanId] : undefined;
  if (activePlanId && roleId) {
    console.log(`[syncDiscordRoles] Adding role ${roleId} for plan ${activePlanId}`);
    const added = await addRole(discordUserId, roleId);
    if (!added) {
      return { success: false, error: "Failed to add role - user may not be in server" };
    }
  } else {
    console.log(
      `[syncDiscordRoles] No role to add - planId: ${activePlanId}, mapped: ${PLAN_TO_ROLE[activePlanId || ""]}`,
    );
  }

  return { success: true };
}

// API endpoint for manual sync (user can trigger from account page)
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { userId } = await getAuth(req);
  if (!userId) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  // The plan is read from the user's row, never from the request body.
  const result = await syncDiscordRoles(userId);

  if (!result.success) {
    return res.status(400).json({ error: result.error });
  }

  return res.status(200).json({ success: true });
}
