/**
 * Client-safe wrappers for query operations.
 * Calls /api/queries — safe to import from Pages Router components.
 */

import type * as blogActions from "@/src/db/actions/blog";
import type * as blogQueries from "@/src/db/queries/blog";
import type { blogPosts } from "@/src/db/schema";

/** A value as it arrives over JSON: Dates are serialized to ISO strings. */
type Jsonified<T> = T extends Date
  ? string
  : T extends (infer U)[]
    ? Jsonified<U>[]
    : T extends object
      ? { [K in keyof T]: Jsonified<T[K]> }
      : T;

type BentoPostJson = Jsonified<Awaited<ReturnType<typeof blogQueries.getPostsForBento>>[number]>;
type PostJson = Jsonified<NonNullable<Awaited<ReturnType<typeof blogQueries.getPostBySlug>>>>;
type CreditsPageJson = Jsonified<Awaited<ReturnType<typeof blogActions.getCreditsPage>>>;
/** getPreLLMPosts filters on `publishedAt < cutoff`, so publishedAt is never null. */
type PreLLMPostJson = { id: number; slug: string; title: string; publishedAt: string };

// The wrappers below take an optional type argument so callers that already describe the
// JSON shape they consume (e.g. via useQuery<T>) can keep doing so.

async function rpc<T>(action: string, params?: Record<string, unknown>): Promise<T> {
  const res = await fetch("/api/queries", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, ...params }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || `Query failed: ${action}`);
  }
  return res.json();
}

/** Get all published bento posts. */
export function getPostsForBento<T = BentoPostJson[]>() {
  return rpc<T>("getPostsForBento");
}

/** Get credits page data (supporters grouped by tier). */
export function getCreditsPage<T = CreditsPageJson>() {
  return rpc<T>("getCreditsPage");
}

/** Get posts published before LLM era. */
export function getPreLLMPosts<T = PreLLMPostJson[]>(limit = 6) {
  return rpc<T>("getPreLLMPosts", { limit });
}

/** Get all unique labels from published posts. */
export function getAllLabels(): Promise<string[]> {
  return rpc("getAllLabels");
}

/** Get watch history for the current user. */
export function getWatchHistory(): Promise<{ slug: string; totalSeconds: number }[]> {
  return rpc("getWatchHistory");
}

/** Get a post by slug (public). */
export function getPostBySlug<T = PostJson | null>(slug: string) {
  return rpc<T>("getPostBySlug", { slug });
}

/** Get a post by slug for editing (includes permission check). */
export function getPostBySlugForEdit<T = Jsonified<typeof blogPosts.$inferSelect> | null>(
  slug: string,
) {
  return rpc<T>("getPostBySlugForEdit", { slug });
}
