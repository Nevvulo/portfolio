import { and, count, eq } from "drizzle-orm";
import { requestIp } from "@/lib/client-ip";
import {
  getCommentCountForPost,
  getCommentReactionsForPost,
  getCommentsForPost,
} from "../actions/blog";
import { getReactionCounts } from "../actions/reactions";
import { getCurrentUser } from "../auth";
import { db } from "../index";
import { MAX_REACTIONS_PER_POST_ANON, MAX_REACTIONS_PER_POST_AUTH } from "../reaction-limits";
import { blogCommentReactions, blogPosts, blogReactions } from "../schema";

type ReactionType = "like" | "helpful" | "insightful";

/** Comments shown before "load more" (matches CommentSection's page size) */
export const COMMENTS_PAGE_SIZE = 20;

/**
 * Everything a post's reactions and comments show to every reader: the same
 * for all visitors, so the post page renders it into its ISR HTML.
 */
export async function getPublicEngagement(postId: number) {
  const [reactionCounts, commentCount, commentReactions, comments] = await Promise.all([
    getReactionCounts(postId),
    getCommentCountForPost(postId),
    getCommentReactionsForPost(postId),
    getCommentsForPost(postId, COMMENTS_PAGE_SIZE, 0),
  ]);
  return { reactionCounts, commentCount, commentReactions, comments };
}

export type PublicEngagement = Awaited<ReturnType<typeof getPublicEngagement>>;

/**
 * The reader's own reactions and remaining budget. The user is resolved once
 * here, where the separate server actions each looked it up again.
 */
export async function getViewerEngagement(postId: number) {
  const user = await getCurrentUser();

  if (!user) {
    const ip = await requestIp();
    const [ipCount] = await db
      .select({ count: count() })
      .from(blogReactions)
      .where(and(eq(blogReactions.postId, postId), eq(blogReactions.ip, ip)));
    return {
      kind: "anon" as const,
      reactionBudget: {
        postRemaining: Math.max(0, MAX_REACTIONS_PER_POST_ANON - (ipCount?.count ?? 0)),
      },
    };
  }

  const [reactionRows, commentReactionRows] = await Promise.all([
    db
      .select({ type: blogReactions.type, count: count() })
      .from(blogReactions)
      .where(and(eq(blogReactions.postId, postId), eq(blogReactions.userId, user.id)))
      .groupBy(blogReactions.type),
    db.query.blogCommentReactions.findMany({
      where: and(eq(blogCommentReactions.postId, postId), eq(blogCommentReactions.userId, user.id)),
      columns: { commentId: true, type: true },
    }),
  ]);

  const myReactions = { like: 0, helpful: 0, insightful: 0, total: 0 };
  for (const row of reactionRows) {
    if (row.type in myReactions && row.type !== "total") {
      myReactions[row.type as ReactionType] = row.count;
      myReactions.total += row.count;
    }
  }

  const myCommentReactions: Record<string, string> = {};
  for (const row of commentReactionRows) myCommentReactions[String(row.commentId)] = row.type;

  return {
    kind: "user" as const,
    myReactions,
    reactionBudget: {
      postRemaining: Math.max(0, MAX_REACTIONS_PER_POST_AUTH - myReactions.total),
    },
    myCommentReactions,
  };
}

export type ViewerEngagement = Awaited<ReturnType<typeof getViewerEngagement>>;

/** Only published posts have engagement to show */
export async function isPublishedPost(postId: number) {
  const post = await db.query.blogPosts.findFirst({
    where: and(eq(blogPosts.id, postId), eq(blogPosts.status, "published")),
    columns: { id: true },
  });
  return Boolean(post);
}
