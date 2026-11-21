"use client";

import { type ReactNode, useId } from "react";
import styled, { css } from "styled-components";
import { Sparkle } from "@/components/decor/Sparkle";
import { SectionHeader } from "@/components/editorial/SectionHeader";
import { DrawOnLine } from "@/components/motion/DrawOn";
import { FadeUp, FadeUpGroup } from "@/components/motion/FadeUp";
import { Button } from "@/components/ui/Button";
import Socials from "@/constants/socials";
import { Chapter, Num } from "./typography";

type IndexEntry = {
  term: string;
  description: ReactNode;
  link?: { href: string; label: string; ariaLabel?: string };
};

const ENTRIES: IndexEntry[] = [
  {
    term: "engineering",
    description: "Full-stack product work for fintech, banking and edtech teams.",
    link: { href: "/work", label: "see my work" },
  },
  {
    term: "projects",
    description: "Side projects, tools and open-source work.",
    link: { href: "/projects", label: "browse", ariaLabel: "browse my projects" },
  },
  {
    term: "games",
    description: (
      <>
        On Roblox now, Steam soon. Golfquest lands in <Num>2026</Num>.
      </>
    ),
    link: { href: "/games", label: "play", ariaLabel: "see my games" },
  },
  {
    term: "writing",
    description: "Articles, tutorials and deep-dives on web development.",
    link: { href: "/learn", label: "read", ariaLabel: "read my articles" },
  },
  {
    term: "music",
    description: "Drum & bass production and DJ sets.",
  },
  {
    term: "streams & videos",
    description: "Live on Twitch, plus videos on YouTube.",
    link: { href: "/live", label: "watch", ariaLabel: "watch streams and videos" },
  },
  {
    term: "community",
    description: "A Discord server full of legends.",
    link: { href: Socials.Discord, label: "join", ariaLabel: "join the discord server" },
  },
  {
    term: "freelance",
    description:
      "Open for contract work. Send an idea or a wireframe and I'll quote within a few days.",
    link: { href: "/consultancy", label: "let's talk" },
  },
];

/** Each dotted leader draws on this long after its row reveals */
const LEADER_DELAY_MS = 150;

/**
 * Chapter 3, "what i do" (spec §9.5, header structure A): a typographic index
 * — a big Fraunces term, a dotted leader that draws itself across, the
 * description and a quiet link — then the toolbox as one sentence. Hovering a
 * linked row slides its term along and crossfades it into the rosewater gradient;
 * the whole row is the link's hit area.
 */
export function WhatIDo() {
  const titleId = useId();

  return (
    <Chapter aria-labelledby={titleId}>
      <SectionHeader id={titleId} title="what i do" />

      <Index forwardedAs="ul" stagger={60} size="sm">
        {ENTRIES.map((entry) => (
          <Row key={entry.term} $linked={Boolean(entry.link)}>
            <TermCell>
              <GutterMark aria-hidden="true">
                <Sparkle size={10} tone="rose" />
              </GutterMark>
              <Term>
                <TermInk>{entry.term}</TermInk>
                <TermGlow aria-hidden="true">{entry.term}</TermGlow>
              </Term>
              <Leader origin="left" delay={LEADER_DELAY_MS} duration={700} />
            </TermCell>
            <Description>{entry.description}</Description>
            <LinkCell>
              {entry.link && (
                <Button variant="quiet" href={entry.link.href} aria-label={entry.link.ariaLabel}>
                  {entry.link.label}
                </Button>
              )}
            </LinkCell>
          </Row>
        ))}
      </Index>

      <Toolbox forwardedAs="p">
        My toolbox: <Tool>TypeScript</Tool>, <Tool>React &amp; Next.js</Tool>,{" "}
        <Tool>Node &amp; Bun</Tool>, <Tool>Rust</Tool> when it needs to be fast, <Tool>Swift</Tool>{" "}
        for iOS, <Tool>PostgreSQL</Tool> underneath, and whichever cloud you've got:{" "}
        <Tool>AWS</Tool>, <Tool>GCP</Tool> or <Tool>Azure</Tool>.
      </Toolbox>
    </Chapter>
  );
}

/* One grid for every row (rows are subgrids), so the term column fits the
   longest term and every description starts on the same line */
const Index = styled(FadeUpGroup)`
  margin: 0;
  padding: 0;
  list-style: none;
  border-bottom: 1px solid var(--hairline);

  @media (min-width: 900px) {
    display: grid;
    grid-template-columns: minmax(max-content, 0.9fr) minmax(0, 2fr) auto;
    column-gap: clamp(20px, 3vw, 40px);
  }
`;

const GutterMark = styled.span`
  position: absolute;
  left: -24px;
  bottom: 0.55em;
  display: flex;
  opacity: 0;
  transition: opacity var(--dur-micro) var(--ease-silk);
  pointer-events: none;
`;

const Term = styled.h3`
  position: relative;
  flex: none;
  margin: 0;
  font-family: var(--font-serif-display);
  font-style: normal;
  font-variation-settings: var(--fr-display);
  font-size: 30px;
  font-weight: 360;
  letter-spacing: -0.02em;
  line-height: 1.1;
  text-transform: lowercase;
  color: var(--ink);
  transition: transform var(--dur-hover) var(--ease-silk);
`;

const TermInk = styled.span`
  transition: opacity var(--dur-hover) var(--ease-silk);
`;

/* the same word in the rosewater gradient, stacked exactly over the ink
   (padding offsets the inset so the glyph overhang keeps its paint) */
const TermGlow = styled.span`
  position: absolute;
  inset: -0.15em -0.1em;
  padding: 0.15em 0.1em;
  background: var(--grad-rosewater);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  -webkit-text-fill-color: transparent;
  opacity: 0;
  transition: opacity var(--dur-hover) var(--ease-silk);
  pointer-events: none;
`;

const Leader = styled(DrawOnLine)`
  flex: 1 1 auto;
  min-width: 24px;
  height: 0;
  margin: 0 16px 0.3em;
  background: none;
  border-bottom: 2px dotted var(--hairline-strong);
`;

const TermCell = styled.div`
  position: relative;
  display: flex;
  align-items: flex-end;
  min-width: 0;
`;

const Description = styled.p`
  margin: 0;
  max-width: 46ch;
  font-family: var(--font-sans);
  font-size: 17px;
  line-height: 1.55;
  color: var(--ink-muted);
`;

const LinkCell = styled.div`
  justify-self: end;

  /* the link's hit area is the whole row. It takes no press transform: one
     would make the link the containing block for its own overlay, shrinking
     the hit area mid-click so the release lands outside the link */
  a,
  a:active {
    position: static;
    transform: none;
  }

  a::before {
    content: "";
    position: absolute;
    inset: 0;
    z-index: 1;
  }
`;

/* the §5.3 row hover says "this row is a link", so only linked rows get it */
const linkedRowHover = css`
  @media (hover: hover) {
    &:hover ${Term} {
      transform: translateX(8px);
    }

    &:hover ${TermInk} {
      opacity: 0;
    }

    &:hover ${TermGlow}, &:hover ${GutterMark} {
      opacity: 1;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    &:hover ${Term} {
      transform: none;
    }
  }
`;

const Row = styled.li<{ $linked: boolean }>`
  position: relative;
  display: grid;
  grid-column: 1 / -1;
  grid-template-columns: subgrid;
  align-items: baseline;
  padding: 18px 0;
  border-top: 1px solid var(--hairline);

  ${(p) => p.$linked && linkedRowHover}

  @media (max-width: 899px) {
    grid-template-columns: minmax(0, 1fr);
    row-gap: 6px;
    padding: 16px 0;

    ${Leader}, ${GutterMark} {
      display: none;
    }

    ${Term} {
      font-size: 28px;
    }

    ${LinkCell} {
      justify-self: start;
      margin-top: 2px;
    }
  }
`;

const Toolbox = styled(FadeUp)`
  max-width: 52ch;
  margin: clamp(28px, 4vw, 40px) 0 0;
  font-family: var(--font-serif-display);
  font-style: italic;
  font-variation-settings: var(--fr-text);
  font-size: 20px;
  font-weight: 360;
  line-height: 1.5;
  color: var(--ink-muted);
`;

const Tool = styled.strong`
  font-family: var(--font-sans);
  font-style: normal;
  font-size: 0.9em;
  font-weight: 600;
  letter-spacing: -0.005em;
  color: var(--ink);
  white-space: nowrap;
`;
