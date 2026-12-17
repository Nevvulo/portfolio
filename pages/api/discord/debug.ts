import { eq } from "drizzle-orm";
import type { NextApiRequest, NextApiResponse } from "next";
import { db } from "@/src/db";
import { users } from "@/src/db/schema";
import { getAuth } from "@/src/lib/auth/server";

/** Shows the signed-in user's linked-account state as stored on their `users` row. */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { userId } = await getAuth(req);
  if (!userId) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  const user = await db.query.users.findFirst({
    where: eq(users.workosId, userId),
    columns: {
      discordId: true,
      discordUsername: true,
      twitchUsername: true,
      robloxUserId: true,
      robloxUsername: true,
      fluxerId: true,
    },
  });

  return res.status(200).json({
    userId,
    connections: user ?? null,
  });
}
