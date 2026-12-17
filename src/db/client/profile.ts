/**
 * Client-safe wrappers for profile operations.
 * Calls /api/profile-actions via fetch().
 */

import type * as actions from "@/src/db/actions/profile";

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
  const res = await fetch("/api/profile-actions", {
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

// TODO: type as Result<"getUserByUsername"> once pages/u/[username].tsx handles nullable urls and untyped jsonb columns
export function getUserByUsername(username: string) {
  return rpc("getUserByUsername", { username });
}

export function getMeForProfile() {
  return rpc<Result<"getMeForProfile">>("getMeForProfile");
}

// TODO: type as Result<"getUserContributions"> once ContributionsModal's Contribution type uses string dates
export function getUserContributions(userId: number) {
  return rpc("getUserContributions", { userId });
}

export function updateProfileLinks(
  links: Array<{ type: string; serviceKey?: string; url: string; title?: string }>,
) {
  return rpc<Result<"updateProfileLinks">>("updateProfileLinks", { links });
}

export function updateShowOnCredits(showOnCredits: boolean) {
  return rpc<Result<"updateShowOnCredits">>("updateShowOnCredits", { showOnCredits });
}
