/**
 * Client-safe wrappers for admin support actions.
 * Calls /api/admin/support-actions — safe for Pages Router.
 */

import type { supporterNotifications, users } from "@/src/db/schema";

/** Shape of a value after a JSON round-trip (Dates arrive as ISO strings). */
type Jsonified<T> = T extends Date
  ? string
  : T extends (infer U)[]
    ? Jsonified<U>[]
    : T extends object
      ? { [K in keyof T]: Jsonified<T[K]> }
      : T;

type UserRow = typeof users.$inferSelect;
type SupporterNotification = Jsonified<typeof supporterNotifications.$inferSelect>;

export interface QuickStats {
  tier1: number;
  tier2: number;
  total: number;
}

export type SuperLegend = Jsonified<
  Pick<
    UserRow,
    | "id"
    | "clerkId"
    | "displayName"
    | "username"
    | "avatarUrl"
    | "tier"
    | "tierValidUntil"
    | "twitchSubTier"
    | "discordBooster"
    | "clerkPlan"
    | "clerkPlanStatus"
    | "founderNumber"
    | "supporterSyncedAt"
    | "linkedServices"
  >
>;

export type SubscriberVerification = Jsonified<
  Pick<
    UserRow,
    | "id"
    | "clerkId"
    | "displayName"
    | "tier"
    | "tierValidUntil"
    | "twitchSubTier"
    | "discordBooster"
    | "clerkPlan"
    | "clerkPlanStatus"
    | "discordHighestRole"
    | "supporterSyncedAt"
  >
>;

export interface ContentDeliveryStats {
  totalPublished: number;
  tier1Posts: number;
  tier2Posts: number;
  vaultFiles: number;
}

async function rpc<T>(action: string, params?: Record<string, unknown>): Promise<T> {
  const res = await fetch("/api/admin/support-actions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, ...params }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || `Support action failed: ${action}`);
  }
  return res.json();
}

export function getQuickStats() {
  return rpc<QuickStats>("getQuickStats");
}
export function listSuperLegends(tierFilter?: string) {
  return rpc<SuperLegend[]>("listSuperLegends", { tierFilter });
}
export function getSubscriberVerification(userId: number) {
  return rpc<SubscriberVerification | null>("getSubscriberVerification", { userId });
}
export function getContentDeliveryStats() {
  return rpc<ContentDeliveryStats>("getContentDeliveryStats");
}
export function listNotifications() {
  return rpc<SupporterNotification[]>("listNotifications");
}
export function sendNotification(data: { title: string; message: string; targetTier: string }) {
  return rpc<SupporterNotification>("sendNotification", data);
}
