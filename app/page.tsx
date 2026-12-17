import { asc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { db } from "@/src/db";
import { getPostsForBento } from "@/src/db/queries/blog";
import { getActiveProjects } from "@/src/db/queries/projects";
import { getAllPublicSoftware, getFeaturedGames } from "@/src/db/queries/software";
import { featuredContent } from "@/src/db/schema";
import { fetchDiscordWidget, summariseDiscordWidget } from "@/utils/discord-widget";
import HomePage from "./HomePage";

export const revalidate = 60; // ISR: revalidate every 60 seconds

export const metadata: Metadata = {
  ...pageMeta({
    description:
      "Nevulo is Blake: a Melbourne software engineer and drum & bass producer making software, games, articles and music, with a community to match.",
    path: "/",
  }),
  // not the template ("X | Nevulo"): the homepage is just the name
  title: { absolute: "Nevulo" },
};

/**
 * Structured data so search engines attribute the site to "Nevulo" (not
 * "nev.so") and connect it to the right profiles.
 */
const JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": "https://nev.so/#website",
      url: "https://nev.so",
      name: "Nevulo",
      alternateName: "nev.so",
      description:
        "Nevulo is Blake: a Melbourne software engineer and drum & bass producer making software, games, articles and music, with a community to match.",
      publisher: { "@id": "https://nev.so/#person" },
    },
    {
      "@type": "Person",
      "@id": "https://nev.so/#person",
      name: "Blake Ward",
      alternateName: "Nevulo",
      url: "https://nev.so",
      image: "https://nev.so/api/og",
      jobTitle: "Software Engineer",
      description:
        "Melbourne-based software engineer, producer/DJ and artist. Ships software, creates games, writes articles, produces music and manages communities.",
      sameAs: [
        "https://github.com/Nevvulo",
        "https://twitch.tv/Nevvulo",
        "https://youtube.com/@Nevvulo",
        "https://lounge.nev.so/@nevulo",
        "https://www.linkedin.com/in/nevulo",
        "https://reddit.com/r/Nevulo",
        "https://dev.to/nevulo",
      ],
    },
  ],
};

export default async function Page() {
  const [
    discordWidget,
    staticLearnPosts,
    staticProjects,
    staticFeaturedGames,
    staticFeaturedContent,
    staticAllSoftware,
  ] = await Promise.all([
    fetchDiscordWidget().catch(() => null),
    getPostsForBento().catch(() => null),
    getActiveProjects().catch(() => null),
    getFeaturedGames().catch(() => null),
    db.query.featuredContent
      .findMany({
        where: eq(featuredContent.slot, "hero"),
        orderBy: [asc(featuredContent.displayOrder)],
      })
      .catch(() => null),
    getAllPublicSoftware().catch(() => null),
  ]);

  return (
    <>
      <script
        type="application/ld+json"
        // biome-ignore lint/security/noDangerouslySetInnerHtml: static JSON-LD, no user input
        dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }}
      />
      <HomePage
        discordWidget={summariseDiscordWidget(discordWidget)}
        staticLearnPosts={staticLearnPosts}
        staticProjects={staticProjects}
        staticFeaturedGames={staticFeaturedGames}
        staticFeaturedContent={staticFeaturedContent}
        staticAllSoftware={staticAllSoftware}
      />
    </>
  );
}
