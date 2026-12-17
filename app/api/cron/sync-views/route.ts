import { sql } from "drizzle-orm";
import { db } from "@/src/db";
import { hasBearerKey } from "@/src/lib/auth/shared-key";

/**
 * Cron: Sync view counts from blog_views table → blog_posts.view_count.
 * Schedule: Hourly via Vercel Cron.
 */
export async function GET(req: Request) {
  if (
    !hasBearerKey({ authorization: req.headers.get("authorization") ?? undefined }, "CRON_SECRET")
  ) {
    return new Response("Unauthorized", { status: 401 });
  }

  // Update view_count on blog_posts from the blog_views count
  await db.execute(sql`
    UPDATE blog_posts
    SET view_count = sub.cnt
    FROM (
      SELECT post_id, COUNT(*) as cnt
      FROM blog_views
      GROUP BY post_id
    ) sub
    WHERE blog_posts.id = sub.post_id
      AND blog_posts.view_count != sub.cnt
  `);

  return Response.json({ ok: true, synced: new Date().toISOString() });
}
