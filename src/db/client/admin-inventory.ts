/**
 * Client-safe wrappers for admin inventory actions.
 * Calls /api/admin/inventory-actions — safe for Pages Router.
 */

import type {
  inventoryItems,
  lootboxTemplates,
  tierClaimables,
  userInventory,
  userLootboxes,
} from "@/src/db/schema";

/** Shape of a value after a JSON round-trip (Dates arrive as ISO strings). */
type Jsonified<T> = T extends Date
  ? string
  : T extends (infer U)[]
    ? Jsonified<U>[]
    : T extends object
      ? { [K in keyof T]: Jsonified<T[K]> }
      : T;

type InventoryItem = Jsonified<typeof inventoryItems.$inferSelect>;
type LootboxTemplate = Jsonified<typeof lootboxTemplates.$inferSelect>;
type TierClaimable = Jsonified<typeof tierClaimables.$inferSelect>;
type OkResponse = { ok: true };

export interface InventoryAnalytics {
  totalItems: number;
  totalOwned: number;
  totalLootboxes: number;
  unopenedLootboxes: number;
  totalClaims: number;
  popularItems: Array<{ itemId: number; count: number }>;
}

async function rpc<T>(action: string, params?: Record<string, unknown>): Promise<T> {
  const res = await fetch("/api/admin/inventory-actions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, ...params }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || `Inventory action failed: ${action}`);
  }
  return res.json();
}

// Item catalog
export function getItemCatalog(opts: { includeArchived: boolean }) {
  return rpc<InventoryItem[]>("getItemCatalog", opts);
}
export function createItem(data: Record<string, unknown>) {
  return rpc<InventoryItem>("createItem", { data });
}
export function updateItem(id: number, data: Record<string, unknown>) {
  return rpc<OkResponse>("updateItem", { id, data });
}
export function archiveItem(id: number) {
  return rpc<OkResponse>("archiveItem", { id });
}
export function unarchiveItem(id: number) {
  return rpc<OkResponse>("unarchiveItem", { id });
}

// Lootbox templates
export function getLootboxTemplates() {
  return rpc<LootboxTemplate[]>("getLootboxTemplates");
}
export function createLootboxTemplate(data: Record<string, unknown>) {
  return rpc<LootboxTemplate>("createLootboxTemplate", { data });
}
export function updateLootboxTemplate(id: number, data: Record<string, unknown>) {
  return rpc<OkResponse>("updateLootboxTemplate", { id, data });
}

// Ship / send
export function shipLootbox(data: Record<string, unknown>) {
  return rpc<Jsonified<typeof userLootboxes.$inferSelect>>("shipLootbox", data);
}
export function sendDirectItem(data: { userId: number; itemId: number; quantity?: number }) {
  return rpc<Jsonified<typeof userInventory.$inferSelect>>("sendDirectItem", data);
}

// Tier claimables
export function getTierClaimables() {
  return rpc<Array<TierClaimable & { item: InventoryItem | null }>>("getTierClaimables");
}
export function createTierClaimable(data: Record<string, unknown>) {
  return rpc<TierClaimable>("createTierClaimable", { data });
}
export function deactivateTierClaimable(id: number) {
  return rpc<OkResponse>("deactivateTierClaimable", { id });
}

// Analytics
export function getInventoryAnalytics() {
  return rpc<InventoryAnalytics>("getInventoryAnalytics");
}
