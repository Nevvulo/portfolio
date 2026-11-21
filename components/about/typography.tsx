"use client";

import styled, { css } from "styled-components";
import { Divider } from "@/components/decor/Divider";

/*
 * Shared type and layout for the /info feature story (spec §9). Everything
 * here is token-driven, so light and dark both come from styles/tokens.css.
 */

/** Body copy (spec §3.3): Figtree, sentence case, max 64ch */
export const bodyText = css`
  --num-weight: 500;
  margin: 0;
  max-width: var(--col-prose);
  font-family: var(--font-sans);
  font-size: clamp(16px, 0.2vw + 15.3px, 17.5px);
  font-weight: 400;
  letter-spacing: -0.003em;
  line-height: 1.65;
  color: var(--ink-muted);

  strong {
    font-weight: 600;
    color: var(--ink);
  }
`;

export const BodyText = styled.p`
  ${bodyText}
`;

/** Numbers in prose: lining, proportional, one weight step up from their text */
export const Num = styled.span`
  font-variant-numeric: lining-nums proportional-nums;
  font-weight: var(--num-weight, 500);
`;

/** One chapter of the page; the anchor target clears the fixed nav */
export const Chapter = styled.section`
  position: relative;
  scroll-margin-top: 96px;

  /* focused programmatically by the masthead's "say hi" */
  &:focus {
    outline: none;
  }
`;

/** The hairline-and-sparkle break between chapters */
export const ChapterDivider = styled(Divider)`
  margin-block: clamp(40px, 5vw, 64px);
`;

/** H3 recipe (spec §3.3), kept for any legacy about-page subheads */
export const Subtitle = styled.h3`
  margin: 8px 0 0;
  font-family: var(--font-serif-display);
  font-style: italic;
  font-variation-settings: var(--fr-sub);
  font-size: clamp(24px, 1vw + 18px, 30px);
  font-weight: 480;
  letter-spacing: -0.012em;
  line-height: 1.15;
  text-transform: lowercase;
  color: var(--ink);
`;
