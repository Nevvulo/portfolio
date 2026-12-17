// Publishing inventory events to netvulo, which fans them out to connected
// services over its WebSocket gateway.
//
// nev.so authenticates as its own registered service. Its token carries only
// the `inventory_events` permission, so it can publish these five event types
// and nothing else. It used to hold netvulo's admin API key for this.

export const INVENTORY_EVENT_TYPES = [
  "INVENTORY_ITEM_GRANTED",
  "LOOTBOX_DELIVERED",
  "LOOTBOX_OPENED",
  "TIER_ITEM_CLAIMED",
  "ITEM_USED",
] as const;

export type InventoryEventType = (typeof INVENTORY_EVENT_TYPES)[number];

export function isInventoryEventType(value: unknown): value is InventoryEventType {
  return typeof value === "string" && (INVENTORY_EVENT_TYPES as readonly string[]).includes(value);
}

export type PublishResult =
  | { ok: true }
  | { ok: false; reason: "not_configured" }
  | { ok: false; reason: "rejected"; status: number }
  | { ok: false; reason: "unreachable" };

/**
 * Netvulo's base URL. Any server speaking the same /api/v1 contract works, so
 * self-hosters point NETVULO_URL at their own. NETVULO_API_URL is the older name.
 */
export function netvuloBaseUrl(): string {
  const url = process.env.NETVULO_URL || process.env.NETVULO_API_URL || "https://net.nev.so";
  return url.trim().replace(/\/+$/, "");
}

export async function publishInventoryEvent(
  eventType: InventoryEventType,
  data: unknown,
  fetchImpl: typeof fetch = fetch,
): Promise<PublishResult> {
  const token = process.env.NETVULO_SERVICE_TOKEN;
  if (!token) return { ok: false, reason: "not_configured" };

  try {
    const response = await fetchImpl(`${netvuloBaseUrl()}/api/v1/events/inventory`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ event_type: eventType, data }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) return { ok: false, reason: "rejected", status: response.status };
    return { ok: true };
  } catch {
    return { ok: false, reason: "unreachable" };
  }
}
