/**
 * Client-safe wrappers for general admin actions.
 * Calls /api/admin/actions — safe for Pages Router.
 */

import type * as actions from "@/src/db/actions/admin";

/** Shape of a value after a JSON round-trip (Dates arrive as ISO strings). */
type Jsonified<T> = T extends Date
  ? string
  : T extends (infer U)[]
    ? Jsonified<U>[]
    : T extends object
      ? { [K in keyof T]: Jsonified<T[K]> }
      : T;

/** JSON response shape of the matching server action. */
type Result<K extends keyof typeof actions> = Jsonified<Awaited<ReturnType<(typeof actions)[K]>>>;

// biome-ignore lint/suspicious/noExplicitAny: a few wrappers below still return untyped JSON because their consumers' local types disagree with the real response shape (see TODOs)
async function rpc<T = any>(action: string, params?: Record<string, unknown>): Promise<T> {
  const res = await fetch("/api/admin/actions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, ...params }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || `Admin action failed: ${action}`);
  }
  return res.json();
}

// Staff management
// TODO: type as Result<"getStaffMembers"> once pages/admin/index.tsx's StaffMember allows `role: number | null`
export function getStaffMembers() {
  return rpc("getStaffMembers");
}
// TODO: type as Result<"searchUsers"> once pages/admin/index.tsx's SearchUser allows `role: number | null`
export function searchUsers(query: string) {
  return rpc("searchUsers", { query });
}
export function addStaff(userId: number, role: number) {
  return rpc<Result<"addStaff">>("addStaff", { userId, role });
}
export function removeStaff(userId: number) {
  return rpc<Result<"removeStaff">>("removeStaff", { userId });
}

// Stream settings
export function getStreamSettings() {
  return rpc<Result<"getStreamSettings">>("getStreamSettings");
}
export function updateStreamChance(data: { streamChance: number; streamChanceMessage?: string }) {
  return rpc<Result<"updateStreamChance">>("updateStreamChance", data);
}
export function getUpcomingEvents() {
  return rpc<Result<"getUpcomingEvents">>("getUpcomingEvents");
}

// YouTube settings
export function getYouTubeSettings() {
  return rpc<Result<"getYouTubeSettings">>("getYouTubeSettings");
}
export function updateYouTubeSettings(data: Record<string, unknown>) {
  return rpc<Result<"updateYouTubeSettings">>("updateYouTubeSettings", { data });
}
export function subscribeYouTube() {
  return rpc<Result<"subscribeYouTube">>("subscribeYouTube");
}

// Discord settings
export function getDiscordSettings() {
  return rpc<Result<"getDiscordSettings">>("getDiscordSettings");
}
export function updateDiscordSettings(data: Record<string, unknown>) {
  return rpc<Result<"updateDiscordSettings">>("updateDiscordSettings", { data });
}

// Moderation
export function getCommentReports() {
  return rpc<Result<"getCommentReports">>("getCommentReports");
}
export function resolveCommentReport(reportId: number, status: string, deleteComment: boolean) {
  return rpc<Result<"resolveCommentReport">>("resolveCommentReport", {
    reportId,
    status,
    deleteComment,
  });
}
export function getContentReports() {
  return rpc<Result<"getContentReports">>("getContentReports");
}
export function resolveContentReport(reportId: number, status: string) {
  return rpc<Result<"resolveContentReport">>("resolveContentReport", { reportId, status });
}
