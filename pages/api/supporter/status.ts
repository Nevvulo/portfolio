import type { NextApiRequest, NextApiResponse } from "next";
import { getCurrentUserApi } from "@/src/db/api-auth";
import { getSupporterStatusFromDb } from "@/src/lib/stripe/status";
import type { SupporterStatusResponse } from "../../../types/supporter";

const STALE_AFTER_MS = 24 * 60 * 60 * 1000;

/** GET → { status, needsSync } for the signed-in user, read from Postgres */
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<SupporterStatusResponse | { error: string }>,
) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const user = await getCurrentUserApi(req);
  if (!user) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  try {
    const result = await getSupporterStatusFromDb(user.id);
    const needsSync =
      !result?.syncedAt || Date.now() - result.syncedAt.getTime() > STALE_AFTER_MS;
    return res.status(200).json({ status: result?.status ?? null, needsSync });
  } catch (error) {
    console.error("[supporter/status] Error:", error);
    return res.status(500).json({ error: "Failed to get supporter status" });
  }
}
