import { NextResponse } from "next/server";
import {
  getPublicEngagement,
  getViewerEngagement,
  isPublishedPost,
} from "@/src/db/queries/engagement";

/**
 * A post's reactions and comments plus the reader's own state, in one GET.
 * Replaces the five-to-nine server actions the post page used to fire on
 * load, which Next runs one after another.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ postId: string }> }) {
  const postId = Number((await params).postId);
  if (!Number.isInteger(postId) || postId <= 0) {
    return NextResponse.json({ error: "Invalid post" }, { status: 400 });
  }

  const [published, publicPart, viewer] = await Promise.all([
    isPublishedPost(postId),
    getPublicEngagement(postId),
    getViewerEngagement(postId),
  ]);
  if (!published) return NextResponse.json({ error: "Not found" }, { status: 404 });

  return NextResponse.json(
    { ...publicPart, viewer },
    // Per-reader (own reactions, IP budget), so never shared or cached
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
