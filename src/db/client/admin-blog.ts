/**
 * Client-safe wrappers for admin blog operations.
 * Calls /api/admin/blog-actions via fetch() — safe to import from Pages Router components.
 */

import type { blogPosts, users } from "@/src/db/schema";

/** Shape of a value after a JSON round-trip (Dates arrive as ISO strings). */
type Jsonified<T> = T extends Date
  ? string
  : T extends (infer U)[]
    ? Jsonified<U>[]
    : T extends object
      ? { [K in keyof T]: Jsonified<T[K]> }
      : T;

type UserRow = typeof users.$inferSelect;
type BlogPostRow = Jsonified<typeof blogPosts.$inferSelect>;
type OkResponse = { ok: true };

export type AdminBlogPost = BlogPostRow & {
  author: Pick<UserRow, "id" | "displayName" | "avatarUrl" | "username"> | null;
};
export type BlogUserSummary = Pick<UserRow, "id" | "displayName" | "username" | "avatarUrl">;
export type BlogUserSearchResult = Pick<
  UserRow,
  "id" | "clerkId" | "displayName" | "username" | "avatarUrl" | "role" | "isCreator"
>;

export interface DetailedAnalytics {
  totalViews: number;
  totalReactions: number;
  totalComments: number;
  newPosts: number;
}

export interface DailyCount {
  date: string;
  count: number;
}

export type PostAnalytics = Pick<
  BlogPostRow,
  "id" | "slug" | "title" | "viewCount" | "contentType"
> & {
  recentViews: number;
  recentReactions: number;
  recentComments: number;
};

export interface MigrationStatus {
  postCount: number;
  migrated: boolean;
}

async function rpc<T>(action: string, params?: Record<string, unknown>): Promise<T> {
  const res = await fetch("/api/admin/blog-actions", {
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

// ===================== POSTS =====================

export function listBlogPosts() {
  return rpc<AdminBlogPost[]>("listPosts");
}

export function getBlogPostContent(postId: number) {
  return rpc<string | null>("getPostContent", { postId });
}

export function createBlogPost(data: {
  slug: string;
  title: string;
  description: string;
  body?: string;
  contentType: string;
  coverImage?: string;
  coverAuthor?: string;
  coverAuthorUrl?: string;
  coverGradientIntensity?: number;
  youtubeId?: string;
  authorId: number;
  collaborators?: number[];
  labels?: string[];
  difficulty?: string;
  readTimeMins?: number;
  visibility?: string;
  bentoSize?: string;
  aiDisclosureStatus?: string;
}) {
  return rpc<BlogPostRow>("createPost", { data });
}

export function updateBlogPost(id: number, data: Record<string, unknown>) {
  return rpc<OkResponse>("updatePost", { id, data });
}

export function updateBentoLayout(
  updates: Array<{ id: number; bentoSize: string; bentoOrder: number }>,
) {
  return rpc<OkResponse>("updateBentoLayout", { updates });
}

export function updateCollaborators(postId: number, collaboratorIds: number[]) {
  return rpc<OkResponse>("updateCollaborators", { postId, collaboratorIds });
}

export function deleteBlogPost(id: number) {
  return rpc<OkResponse>("deletePost", { id });
}

export function publishBlogPost(id: number) {
  return rpc<OkResponse>("publishPost", { id });
}

export function unpublishBlogPost(id: number) {
  return rpc<OkResponse>("unpublishPost", { id });
}

export function archiveBlogPost(id: number) {
  return rpc<OkResponse>("archivePost", { id });
}

// ===================== USERS =====================

export function getUsersByIds(ids: number[]) {
  return rpc<BlogUserSummary[]>("getUsersByIds", { ids });
}

export function searchUsers(query: string) {
  return rpc<BlogUserSearchResult[]>("searchUsers", { query });
}

export function getCreatorId(): Promise<number> {
  return rpc<number>("getCreatorId");
}

// ===================== ANALYTICS =====================

export function getDetailedAnalytics(days: number) {
  return rpc<DetailedAnalytics>("getDetailedAnalytics", { days });
}

export function getViewsOverTime(days: number) {
  return rpc<DailyCount[]>("getViewsOverTime", { days });
}

export function getReactionsOverTime(days: number) {
  return rpc<DailyCount[]>("getReactionsOverTime", { days });
}

export function getCommentsOverTime(days: number) {
  return rpc<DailyCount[]>("getCommentsOverTime", { days });
}

export function getAllPostsAnalytics(days: number) {
  return rpc<PostAnalytics[]>("getAllPostsAnalytics", { days });
}

// ===================== MIGRATION =====================

export function getMigrationStatus() {
  return rpc<MigrationStatus>("getMigrationStatus");
}
