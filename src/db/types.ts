/**
 * Shared types inferred from Drizzle schema.
 * Use these instead of Convex Doc<"tableName"> types.
 */
import type { InferSelectModel } from "drizzle-orm";
import type {
  blogComments,
  blogPosts,
  blogReactions,
  projects,
  roles,
  software,
  technologies,
  users,
} from "./schema";

export type User = InferSelectModel<typeof users>;
export type BlogPost = InferSelectModel<typeof blogPosts>;
export type BlogComment = InferSelectModel<typeof blogComments>;
export type BlogReaction = InferSelectModel<typeof blogReactions>;
export type Project = InferSelectModel<typeof projects>;
export type Software = InferSelectModel<typeof software>;
export type Technology = InferSelectModel<typeof technologies>;
export type Role = InferSelectModel<typeof roles>;

// ============================================
// Admin settings (jsonb blobs on admin_settings)
// ============================================

export type PostVisibility = "public" | "members" | "tier1" | "tier2";

/** admin_settings.youtube: how new YouTube uploads become posts */
export interface YouTubeSettings {
  channelId?: string;
  autoPublish?: boolean;
  defaultLabels?: string[];
  defaultVisibility?: PostVisibility;
  /** Hub lease expiry (ms since epoch), written when the hub verifies the callback */
  subscriptionExpiresAt?: number;
}

export interface DiscordChannelConfig {
  channelId: string;
  channelType: "forum" | "text";
  webhookUrl?: string;
}

/** admin_settings.discord: where new posts are announced */
export interface DiscordSettings {
  botEnabled?: boolean;
  useUserToken?: boolean;
  channels?: {
    article?: DiscordChannelConfig;
    video?: DiscordChannelConfig;
    news?: DiscordChannelConfig;
  };
}

export type { ProfileLink } from "./schema";
