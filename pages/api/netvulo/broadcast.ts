import type { NextApiRequest, NextApiResponse } from "next";
import { hasSharedKey } from "@/src/lib/auth/shared-key";
import { isInventoryEventType, publishInventoryEvent } from "@/src/lib/netvulo/events";

/**
 * Relays an inventory event to netvulo for WebSocket broadcasting.
 *
 * Callers are our own jobs, authenticated with INVENTORY_API_KEY. The relay to
 * netvulo uses this site's service token (NETVULO_SERVICE_TOKEN), which can
 * publish inventory events only. See src/lib/netvulo/events.ts.
 */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  if (!hasSharedKey(req.headers, "x-api-key", "INVENTORY_API_KEY")) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  const { eventType, payload } = req.body ?? {};
  if (!eventType || !payload) {
    return res.status(400).json({ error: "Missing eventType or payload" });
  }
  if (!isInventoryEventType(eventType)) {
    return res.status(400).json({ error: "Not an inventory event type" });
  }

  const result = await publishInventoryEvent(eventType, payload);
  if (result.ok) return res.status(200).json({ success: true });

  if (result.reason === "not_configured") {
    console.warn("[netvulo/broadcast] NETVULO_SERVICE_TOKEN not configured, skipping broadcast");
    return res.status(200).json({ skipped: true, reason: "netvulo not configured" });
  }
  if (result.reason === "rejected") {
    console.error(`[netvulo/broadcast] Netvulo refused the event: ${result.status}`);
    return res.status(502).json({ error: "Broadcast failed", status: result.status });
  }
  console.error("[netvulo/broadcast] Netvulo unreachable");
  return res.status(502).json({ error: "Broadcast failed" });
}
