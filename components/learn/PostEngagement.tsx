"use client";

import { useQuery } from "@tanstack/react-query";
import { createContext, type ReactNode, useContext, useEffect, useState } from "react";
import type { PublicEngagement, ViewerEngagement } from "@/src/db/queries/engagement";

/**
 * A post's reactions and comments, read through one React Query entry.
 *
 * The post page renders the public part into its ISR HTML (counts and the
 * first page of comments show with no request at all). Once the browser is
 * idle, one GET to /api/learn/[id]/engagement refreshes it and adds the
 * reader's own reactions and budget. Every write invalidates this one key.
 */
export type PostEngagement = PublicEngagement & { viewer: ViewerEngagement | null };

export const postEngagementKey = (postId: number) => ["post-engagement", postId] as const;

/** Dates arrive as strings over JSON; the comment UI expects Date objects */
function reviveCommentDates<T extends { createdAt: unknown; editedAt: unknown }>(comment: T): T {
  return {
    ...comment,
    createdAt: new Date(comment.createdAt as string),
    editedAt: comment.editedAt ? new Date(comment.editedAt as string) : null,
  };
}

async function fetchPostEngagement(postId: number): Promise<PostEngagement> {
  const res = await fetch(`/api/learn/${postId}/engagement`, { cache: "no-store" });
  if (!res.ok) throw new Error(`Engagement request failed: ${res.status}`);
  const data = (await res.json()) as PostEngagement;
  return {
    ...data,
    comments: {
      ...data.comments,
      comments: data.comments.comments.map((c) => ({
        ...reviveCommentDates(c),
        replies: c.replies.map(reviveCommentDates),
      })),
    },
  };
}

interface EngagementSeed {
  postId: number;
  initial: PostEngagement | null;
  /** False until the browser is idle after load; the refresh waits for it */
  ready: boolean;
}

const EngagementSeedContext = createContext<EngagementSeed | null>(null);

export function PostEngagementProvider({
  postId,
  initial,
  children,
}: {
  postId: number;
  initial: PublicEngagement | null;
  children: ReactNode;
}) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (typeof window.requestIdleCallback === "function") {
      const id = window.requestIdleCallback(() => setReady(true), { timeout: 1500 });
      return () => window.cancelIdleCallback(id);
    }
    const id = setTimeout(() => setReady(true), 1);
    return () => clearTimeout(id);
  }, []);

  return (
    <EngagementSeedContext.Provider
      value={{ postId, initial: initial ? { ...initial, viewer: null } : null, ready }}
    >
      {children}
    </EngagementSeedContext.Provider>
  );
}

export function usePostEngagement(postId: number) {
  const seed = useContext(EngagementSeedContext);
  const own = seed?.postId === postId ? seed : null;
  return useQuery({
    queryKey: postEngagementKey(postId),
    queryFn: () => fetchPostEngagement(postId),
    initialData: own?.initial ?? undefined,
    // The ISR snapshot can be minutes old, so it always counts as stale and is
    // refreshed as soon as the query is enabled
    initialDataUpdatedAt: 0,
    enabled: own ? own.ready : true,
    staleTime: 10_000,
  });
}
