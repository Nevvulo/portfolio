/**
 * Client-safe wrappers for inventory, vault, and lootbox operations.
 * Calls /api/inventory-actions via fetch().
 */

import type * as actions from "@/src/db/actions/inventory";

type Result<K extends keyof typeof actions> = Awaited<ReturnType<(typeof actions)[K]>>;

async function rpc<T>(action: string, params?: Record<string, unknown>): Promise<T> {
  const res = await fetch("/api/inventory-actions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, ...params }),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(body.error || `Request failed: ${res.status}`);
  }
  return res.json();
}

// ===================== VAULT =====================

export function getVaultContent(limit: number, offset: number) {
  // Items arrive JSON-serialized (dates as strings), so callers narrow them to their own view type.
  return rpc<{ items: unknown[]; hasMore: boolean }>("getVaultContent", { limit, offset });
}

// ===================== INVENTORY =====================

export function getMyInventory() {
  return rpc<Result<"getMyInventory">>("getMyInventory");
}

export function getMyLootboxes(opened: boolean) {
  return rpc<Result<"getMyLootboxes">>("getMyLootboxes", { opened });
}

export function getAvailableClaimables() {
  return rpc<Result<"getAvailableClaimables">>("getAvailableClaimables");
}

export function claimTierItem(tierClaimableId: number) {
  return rpc<Result<"claimTierItem">>("claimTierItem", { tierClaimableId });
}

export function useConsumableItem(inventoryEntryId: number) {
  return rpc<Result<"useConsumableItem">>("useConsumableItem", { inventoryEntryId });
}

export function openLootbox(lootboxId: number) {
  return rpc<Result<"openLootbox">>("openLootbox", { lootboxId });
}
