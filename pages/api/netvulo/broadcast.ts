import type { NextApiRequest, NextApiResponse } from "next";
import { NETVULO_API_KEY, netvuloApiUrl } from "@/lib/netvulo";
import { secretMatches } from "@/lib/secrets";

/**
 * Netvulo event broadcast relay.
 *
 * Internal callers (authenticated with INVENTORY_API_KEY) POST an event here and
 * it is forwarded to Netvulo, which fans it out to connected WebSocket clients.
 *
 * Event types:
 * - INVENTORY_ITEM_GRANTED
 * - LOOTBOX_DELIVERED
 * - LOOTBOX_OPENED
 * - TIER_ITEM_CLAIMED
 * - ITEM_USED
 */

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  if (!secretMatches(req.headers["x-api-key"], process.env.INVENTORY_API_KEY)) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  const { eventType, payload } = req.body;

  if (!eventType || !payload) {
    return res.status(400).json({ error: "Missing eventType or payload" });
  }

  const broadcastUrl = netvuloApiUrl("events", "broadcast");
  if (!broadcastUrl || !NETVULO_API_KEY) {
    console.warn("[netvulo/broadcast] NETVULO_URL or NETVULO_API_KEY not configured, skipping");
    return res.status(200).json({ skipped: true, reason: "netvulo not configured" });
  }

  try {
    const response = await fetch(broadcastUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Api-Key": NETVULO_API_KEY,
      },
      signal: AbortSignal.timeout(10_000),
      body: JSON.stringify({
        event_type: eventType,
        data: payload,
        timestamp: Date.now(),
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`[netvulo/broadcast] Failed: ${response.status} ${errorText}`);
      return res.status(502).json({ error: "Broadcast failed", status: response.status });
    }

    return res.status(200).json({ success: true });
  } catch (error) {
    console.error("[netvulo/broadcast] Error:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
}
