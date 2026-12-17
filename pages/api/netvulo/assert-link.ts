import { eq } from "drizzle-orm";
import type { NextApiRequest, NextApiResponse } from "next";
import { db } from "@/src/db";
import { users } from "@/src/db/schema";
import { getAuth } from "@/src/lib/auth/server";
import { resolveServiceLink } from "@/src/lib/netvulo/service-link";

type LinkedService = {
  slug: string;
  serviceUserId?: string;
  serviceUsername?: string;
  linkedAt: number;
};

/**
 * Can the signed-in user link this service? Answered from their own row:
 * nev.so holds the linked Roblox, Discord and Fluxer accounts, so nothing is
 * sent to netvulo and no user id leaves this server.
 */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const slug = req.body?.slug;
  if (!slug || typeof slug !== "string") {
    return res.status(400).json({ error: "Missing service slug" });
  }

  const { userId } = await getAuth(req);
  if (!userId) {
    return res.status(401).json({ error: "Not authenticated" });
  }

  try {
    const user = await db.query.users.findFirst({
      where: eq(users.workosId, userId),
      columns: {
        id: true,
        discordId: true,
        fluxerId: true,
        robloxUserId: true,
        robloxUsername: true,
        linkedServices: true,
      },
    });

    const result = resolveServiceLink(slug, user);
    if (!result) {
      return res
        .status(404)
        .json({ linked: false, error: "This service does not support linking" });
    }

    if (result.linked && user) {
      const existing = (user.linkedServices as LinkedService[] | null) ?? [];
      if (!existing.some((s) => s.slug === slug)) {
        const updated = [
          ...existing,
          {
            slug,
            serviceUserId: result.serviceUserId,
            serviceUsername: result.serviceUsername,
            linkedAt: Date.now(),
          },
        ];
        await db.update(users).set({ linkedServices: updated }).where(eq(users.id, user.id));
      }
    }

    return res.status(200).json(result);
  } catch (error) {
    console.error("[assert-link] Failed:", error);
    return res.status(500).json({ linked: false, error: "Failed to check linked accounts" });
  }
}
