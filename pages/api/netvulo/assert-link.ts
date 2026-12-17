import { eq } from "drizzle-orm";
import type { NextApiRequest, NextApiResponse } from "next";
import { isValidServiceSlug, netvuloApiUrl } from "@/lib/netvulo";
import { getAuth } from "@/src/lib/auth/server";
import { db } from "@/src/db";
import { users } from "@/src/db/schema";

type AssertLinkResponse = {
  linked: boolean;
  service_user_id?: string;
  service_username?: string;
  error?: string;
};

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const slug: unknown = req.body?.slug;
  if (!isValidServiceSlug(slug)) {
    return res.status(400).json({ error: "Invalid service slug" });
  }

  // Get authenticated user
  const { userId } = await getAuth(req);
  if (!userId) {
    return res.status(401).json({ error: "Not authenticated" });
  }

  // Discord ID comes from the user's row (Discord is no longer a login provider)
  let discordId: string | undefined;
  try {
    const row = await db.query.users.findFirst({
      where: eq(users.workosId, userId),
      columns: { discordId: true },
    });
    discordId = row?.discordId ?? undefined;
  } catch (error) {
    console.error("[assert-link] Failed to load user:", error);
  }

  const assertLinkUrl = netvuloApiUrl("services", slug, "assert-link");
  if (!assertLinkUrl) {
    return res.status(503).json({ linked: false, error: "Netvulo is not configured" });
  }

  try {
    const response = await fetch(assertLinkUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      signal: AbortSignal.timeout(10_000),
      body: JSON.stringify({
        // Netvulo's field name is historical; the value is now the WorkOS user id.
        clerk_id: userId,
        discord_id: discordId,
      }),
    });

    if (!response.ok) {
      const text = await response.text();
      console.error(`[assert-link] Netvulo returned ${response.status}:`, text);
      return res.status(502).json({
        linked: false,
        error: `Service error: ${response.status}`,
      });
    }

    const data: AssertLinkResponse = await response.json();

    // If linked, persist to Postgres
    if (data.linked) {
      try {
        const user = await db.query.users.findFirst({
          where: eq(users.workosId, userId),
          columns: { id: true, linkedServices: true },
        });

        if (user) {
          const existing =
            (user.linkedServices as Array<{
              slug: string;
              serviceUserId?: string;
              serviceUsername?: string;
              linkedAt: number;
            }> | null) ?? [];
          if (!existing.some((s) => s.slug === slug)) {
            const updated = [
              ...existing,
              {
                slug,
                serviceUserId: data.service_user_id,
                serviceUsername: data.service_username,
                linkedAt: Date.now(),
              },
            ];
            await db.update(users).set({ linkedServices: updated }).where(eq(users.id, user.id));
          }
        }
      } catch (dbError) {
        // Log but don't fail - the link was still successful
        console.error("[assert-link] Failed to persist to Postgres:", dbError);
      }
    }

    return res.status(200).json({
      linked: data.linked,
      serviceUserId: data.service_user_id,
      serviceUsername: data.service_username,
      error: data.error,
    });
  } catch (error) {
    console.error("[assert-link] Request failed:", error);
    return res.status(500).json({
      linked: false,
      error: "Failed to connect to service",
    });
  }
}
