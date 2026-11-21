import { pageMeta } from "@/lib/seo";
import type { Metadata } from "next";
import { Suspense } from "react";
import { getPostsForBento } from "@/src/db/queries/blog";
import LearnIndex from "./LearnIndex";

// ISR: regenerate every 60s so new posts appear without redeploying
export const revalidate = 60;

export const metadata: Metadata = pageMeta({
  title: "Explore",
  description:
    "Articles, tutorials, videos and clips from Blake (Nevulo) on web development, software engineering, games and music.",
  path: "/learn",
});

export default async function Page() {
  const posts = await getPostsForBento().catch(() => []);
  return (
    <Suspense>
      <LearnIndex posts={posts} />
    </Suspense>
  );
}
