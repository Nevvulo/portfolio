"use client";

import { Gamepad2, Headphones, Heart, type LucideIcon, PenLine, Radio, Zap } from "lucide-react";
import { useId } from "react";
import styled, { keyframes } from "styled-components";
import { HandDrawnIcon } from "@/components/decor/HandDrawnIcon";
import { SectionHeader } from "@/components/editorial/SectionHeader";
import { FadeUpGroup } from "@/components/motion/FadeUp";
import { Chapter } from "./typography";

const LIKES: Array<{ icon: LucideIcon; item: string; aside: string }> = [
  { icon: Headphones, item: "drum & bass", aside: "i produce it and dj it" },
  { icon: Gamepad2, item: "making games", aside: "golfquest is the current one" },
  { icon: Radio, item: "streaming", aside: "come hang on twitch" },
  { icon: Zap, item: "fast software", aside: "hence all the rust" },
  { icon: PenLine, item: "writing it all down", aside: "articles, tutorials & deep-dives" },
  { icon: Heart, item: "a good community", aside: "come say hi in my discord" },
];

/**
 * Chapter 2, "what i like" (spec §9.4, header structure B — the page's one
 * squiggle): scrapbook rows of hand-drawn icons, big Fraunces items and
 * Shantell asides on stitched rules, two across on wide screens.
 */
export function WhatILike() {
  const titleId = useId();

  return (
    <Chapter aria-labelledby={titleId}>
      <SectionHeader id={titleId} title="what i like" squiggle="like" />

      <Rows forwardedAs="ul" stagger={60} size="sm">
        {LIKES.map((like) => (
          <Row key={like.item}>
            <HandDrawnIcon icon={like.icon} />
            <Item>{like.item}</Item>
            <Aside>{like.aside}</Aside>
          </Row>
        ))}
      </Rows>
    </Chapter>
  );
}

const wiggle = keyframes`
  0% { transform: rotate(0deg); }
  35% { transform: rotate(-8deg); }
  70% { transform: rotate(6deg); }
  100% { transform: rotate(0deg); }
`;

const Rows = styled(FadeUpGroup)`
  margin: 0;
  padding: 0;
  list-style: none;

  @media (min-width: 900px) {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    column-gap: clamp(32px, 5vw, 72px);
  }
`;

const Item = styled.span`
  display: inline-block;
  font-family: var(--font-serif-display);
  font-style: normal;
  font-variation-settings: var(--fr-sub);
  font-size: clamp(24px, 1.4vw + 14px, 32px);
  font-weight: 380;
  letter-spacing: -0.015em;
  line-height: 1.1;
  text-transform: lowercase;
  color: var(--ink);
  transition: transform var(--dur-hover) var(--ease-silk);
`;

const Aside = styled.span`
  display: inline-block;
  font-family: var(--font-hand);
  font-variation-settings: var(--hand-axes);
  font-size: 16.5px;
  font-weight: 450;
  line-height: 1.3;
  color: var(--ink-muted);
  transform: rotate(-1deg);
  transform-origin: left center;
`;

const Row = styled.li`
  position: relative;
  display: grid;
  grid-template-columns: 40px minmax(0, 1fr);
  grid-template-areas:
    "icon item"
    "icon aside";
  align-items: baseline;
  column-gap: clamp(14px, 2vw, 20px);
  row-gap: 2px;
  padding: 16px 0 14px;

  /* stitched rule above every row but the first (the first two when two across) */
  & + &::before {
    content: "";
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 1.5px;
    background: repeating-linear-gradient(
      90deg,
      var(--hairline-strong) 0 6px,
      transparent 6px 12px
    );
  }

  @media (min-width: 900px) {
    &:nth-child(2)::before {
      content: none;
    }
  }

  [data-hand-icon] {
    grid-area: icon;
    align-self: center;
    transform-origin: 50% 80%;
  }

  ${Item} {
    grid-area: item;
  }

  ${Aside} {
    grid-area: aside;
  }

  @media (hover: hover) and (prefers-reduced-motion: no-preference) {
    &:hover [data-hand-icon] {
      animation: ${wiggle} var(--dur-petal) var(--ease-petal);
    }

    &:hover ${Item} {
      transform: translateX(6px);
    }
  }

  @media (max-width: 639px) {
    grid-template-columns: 32px minmax(0, 1fr);
    padding: 14px 0 12px;

    [data-hand-icon] {
      width: 32px;
      height: 32px;
    }

    [data-hand-icon] svg {
      width: 32px;
      height: 32px;
    }
  }
`;
