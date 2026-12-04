/**
 * Consultancy section config. Everything copy- or link-shaped for the homepage
 * consultancy section lives here so it can be tuned without touching layout.
 * House rule for this copy: plain first person, concrete nouns, no em dashes.
 *
 * Env overrides (all optional, NEXT_PUBLIC_* so they reach the client):
 * - NEXT_PUBLIC_CAL_URL              e.g. https://cal.com/nevulo/15min
 * - NEXT_PUBLIC_CONSULTANCY_HEADLINE  "first line|second line" (the pipe splits
 *                                     the plain lead from the gradient payoff)
 */

const envHeadline = process.env.NEXT_PUBLIC_CONSULTANCY_HEADLINE?.split("|").map((s) => s.trim());

export const CONSULTANCY = {
  /** Handwritten note above the headline (six words or fewer, house rule) */
  annotation: "taking on new projects",

  /** The headline: `lead` sets up, `payoff` lands in the candy gradient */
  headline: {
    lead: envHeadline?.[0] || "AI will get you halfway there,",
    payoff: envHeadline?.[1] || "I'll get you the rest of the way.",
  },

  /** The story between the headline and the proof, one beat per scroll */
  story: {
    /** Beat 1, beside the prompt box */
    quick: "It's quicker than ever to put something on a screen.",
    /** What the little chat box types out (bold runs render in bold) */
    prompt: [
      { text: "gib me brand new website, make " },
      { text: "no mistakes", bold: true },
      { text: "!!" },
    ],
    /** Beat 2: the questions a prototype can't answer */
    questions: [
      "What about security?",
      "Can you handle more users?",
      "and, what about making sure it runs 24/7, no matter what?",
    ],
    /** Beat 3: the turn */
    turn: "That's where I can help.",
    /** Under the company cards */
    proof:
      "Shipping production-grade software for millions of users is exactly what I specialise in.",
    /** Above the two-path picker */
    cta: {
      lead: "Are you ready to take your idea to the next level?",
      payoff: "Let's have a chat.",
    },
  },

  /** Credibility cards: where Blake has shipped production software. They
   *  rotate one at a time (components/home/consultancy/ClientCards.tsx);
   *  logos live in public/images/clients/ as 256px PNGs. */
  clientsLabel: "shipped production software for",
  clients: [
    {
      name: "Commonwealth Bank",
      logo: "/images/clients/commbank.png",
      role: "Software Engineer, Unloan",
      years: "since 2024",
      detail: "Building Australia's first fully digital home loan.",
    },
    {
      name: "Compass Education",
      logo: "/images/clients/compass.png",
      role: "Mobile Software Engineer",
      years: "2023 to 2024",
      detail: "School software used by thousands of schools in 5 countries.",
    },
    {
      name: "Flux",
      logo: "/images/clients/flux.png",
      role: "Founding Engineer",
      years: "2020 to 2023",
      detail: "A money app for 200,000 Aussies, acquired by Netwealth.",
    },
  ],

  /** The two-path picker */
  paths: {
    book: {
      title: "Book a call",
      subtitle: "30 minutes with me, on video",
      meta: "free, no pitch deck needed",
    },
    form: {
      title: "Send me the details",
      subtitle: "I'll reply within 2 business days",
      meta: "takes about 2 minutes",
    },
  },

  /** Cal.com scheduling link; defaults to the 15 minute intro call */
  calUrl: process.env.NEXT_PUBLIC_CAL_URL || "https://cal.com/nevulo/15min",

  /** Promise shown after a form submission */
  replyPromise: "within 2 business days",
} as const;

export type ConsultancyPath = keyof typeof CONSULTANCY.paths;
