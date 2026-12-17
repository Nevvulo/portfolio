/**
 * Every string on /info, plus switches to hide whole sections or single rows.
 *
 * Inline formatting (only where a field says "rich"):
 *   **bold**          strong text (in the toolbox line: a highlighted tool name)
 *   ==highlight==     the hand-drawn highlighter mark
 *   [label](href)     an underlined link (external hrefs open as normal links)
 *   {{150,000}}       a number, set in lining figures one weight heavier
 *
 * Anything that touches the consultancy offering is also gated by
 * FEATURES.consultancy in constants/features.ts.
 */

import { GOLFQUEST } from "./golfquest";
import Socials from "./socials";

/** Hide a whole chapter by setting it to false. Dividers adjust on their own. */
export const INFO_SECTIONS = {
  masthead: true,
  whoIAm: true,
  whatILike: true,
  whatIDo: true,
  sayHi: true,
};

export type InfoSectionId = keyof typeof INFO_SECTIONS;

/** Display order, top to bottom */
export const INFO_SECTION_ORDER: InfoSectionId[] = [
  "masthead",
  "whoIAm",
  "whatILike",
  "whatIDo",
  "sayHi",
];

export const INFO_META = {
  title: "Info | Nevulo",
  description:
    "Blake (nevulo) is a Melbourne software engineer and drum & bass producer. Here's who I am, what I do and how to say hi.",
  ogDescription: "Software engineer and drum & bass producer based in Melbourne, Australia.",
  twitterDescription: "Software engineer based in Melbourne, Australia.",
  ogSubtitle: "Software Engineer | Melbourne, Australia",
};

export const INFO_MASTHEAD = {
  /** handwritten note above the title */
  annotation: "",
  /** the big title. The first "i" gets the sparkle dot, so keep one in the first word */
  title: "hi, i'm blake",
  lede: "Engineer, producer, artist. I'm passionate about giving people the best experiences because that's what they deserve.",
  location: "Melbourne, Australia",
  /** hidden when FEATURES.consultancy is false, or set show: false */
  availability: { show: true, label: "taking on freelance projects", href: "/#consultancy" },
  primaryButton: "say hi",
  resumeButton: { show: true, label: "résumé", href: "/resume.pdf" },
  socials: ["github", "linkedin", "twitch", "youtube", "mastodon"] as const,
};

export const INFO_WHO_I_AM = {
  annotation: "",
  title: "who am i",
  /** rich. The big first paragraph */
  lead: "I'm Blake, though most of the internet knows me as nevulo. I'm a senior full-stack engineer with {{7+}} years in fintech, digital banking and edtech.",
  /** rich. The paragraphs after the lead. The pull quote hangs beside the first of these */
  paragraphs: [
    "Most recently I helped build [Unloan](https://unloan.com.au), Commonwealth Bank's digital home loan, working on its core payment and account systems. Before that I spent a year at Compass Education on the apps thousands of schools use, and three years as a ==founding engineer== at Flux Finance, from the early days through to its acquisition by Netwealth.",
    "Outside the day job I run **Nevulo Studios**, where my side projects live: bots, games, websites, and more fun stuff.",
  ],
  /** rich. Set to "" to hide */
  pullQuote: "Early days to acquisition, with {{150,000}} users by the end.",
};

export const INFO_WHAT_I_LIKE = {
  title: "what i like",
  /** one word from the title that gets the squiggle underline ("" for none) */
  squiggle: "like",
  /** icon names map to lucide icons in components/about/WhatILike.tsx */
  items: [
    {
      show: true,
      icon: "gamepad",
      item: "making experiences",
      aside: "golfquest is the current one, in pre-release now",
    },
    { show: true, icon: "headphones", item: "drum & bass", aside: "i produce it and dj it" },
    {
      show: true,
      icon: "zap",
      item: "performance",
      aside: "making it unreasonably fast and scalable",
    },
    { show: true, icon: "shield", item: "security", aside: "keeping people's data safe" },
    {
      show: true,
      icon: "pen",
      item: "writing",
      aside: "articles, tutorials & deep-dives",
    },
    { show: true, icon: "heart", item: "a good community", aside: "come say hi in my discord" },
  ],
} as const;

export const INFO_WHAT_I_DO = {
  title: "what i do",
  /**
   * description is rich. link is optional; ariaLabel is what screen readers
   * hear instead of the short label. `consultancy: true` rows also hide when
   * FEATURES.consultancy is off.
   */
  entries: [
    {
      show: true,
      term: "engineering",
      description: "Full-stack product work for fintech, banking and edtech teams.",
      link: { href: "/work", label: "see my work" },
    },
    {
      show: true,
      term: "projects",
      description: "Side projects, tools and open-source work.",
      link: { href: "/projects", label: "browse", ariaLabel: "browse my projects" },
    },
    {
      show: true,
      term: "games",
      description: `On Roblox now, Steam soon. [Golfquest](${GOLFQUEST.url}) is out in pre-release: come play it.`,
      link: { href: "/games", label: "play", ariaLabel: "see my games" },
    },
    {
      show: true,
      term: "writing",
      description: "Articles, tutorials and deep-dives on web development.",
      link: { href: "/learn", label: "read", ariaLabel: "read my articles" },
    },
    {
      show: true,
      term: "music",
      description: "Drum & bass production and DJ sets.",
    },
    {
      show: true,
      term: "streams & videos",
      description: "Live on Twitch, plus videos on YouTube.",
      link: { href: "/live", label: "watch", ariaLabel: "watch streams and videos" },
    },
    {
      show: true,
      term: "community",
      description: "A Discord server full of legends.",
      link: { href: Socials.Discord, label: "join", ariaLabel: "join the discord server" },
    },
    {
      show: true,
      consultancy: true,
      term: "freelance",
      description:
        "Open for contract work. Send an idea or a wireframe and I'll quote within a few days.",
      link: { href: "/consultancy", label: "let's talk" },
    },
  ],
  /** rich; **name** marks a tool. Set to "" to hide */
  toolbox:
    "My toolbox: **TypeScript**, **React & Next.js**, **Node & Bun**, **Rust** when it needs to be fast, **Swift** for iOS, **PostgreSQL** underneath, and whichever cloud you've got: **AWS**, **GCP** or **Azure**.",
};

export const INFO_SAY_HI = {
  annotation: "inbox's open",
  title: "say hi",
  lede: "For collabs, freelance work, or just to tell me you liked a thing.",
  copyButton: "copy",
  copiedToast: "copied!",
  /** set show: false to drop a row. Profile URLs live in constants/socials.ts */
  platforms: [
    { show: true, name: "github", handle: "@Nevvulo", href: Socials.GitHub },
    { show: true, name: "linkedin", handle: "Blake Ward", href: Socials.LinkedIn },
    { show: true, name: "twitch", handle: "@Nevvulo", href: Socials.Twitch },
    { show: true, name: "youtube", handle: "@Nevvulo", href: Socials.YouTube },
    { show: true, name: "reddit", handle: "r/Nevulo", href: Socials.Reddit },
    { show: true, name: "mastodon", handle: "@nevulo", href: Socials.Mastodon },
  ],
  /** Set to "" to hide */
  notice:
    "Reporting a security vulnerability or privacy concern in one of my projects? Please reach out via email above.",
  /** handwritten sign-off; a sparkle sits between the two parts. "" hides it */
  signOff: { before: "", after: "" },
};
