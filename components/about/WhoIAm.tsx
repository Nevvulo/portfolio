"use client";

import { useId } from "react";
import styled from "styled-components";
import { SectionHeader } from "@/components/editorial/SectionHeader";
import { DrawOnLine } from "@/components/motion/DrawOn";
import { FadeUpGroup } from "@/components/motion/FadeUp";
import { INFO_WHO_I_AM as COPY } from "@/constants/info";
import { rich } from "./rich";
import { bodyText, Chapter } from "./typography";

/** Paragraphs reveal 90ms apart */
const STAGGER_MS = 90;

/**
 * Chapter 1, "this is who i am" (spec §9.3, header structure C): a lead
 * paragraph and two more in a 60ch column, with a pull-quote hanging in the
 * left margin beside the second.
 */
export function WhoIAm() {
  const titleId = useId();

  return (
    <Chapter aria-labelledby={titleId}>
      <SectionHeader
        id={titleId}
        annotation={COPY.annotation || undefined}
        title={COPY.title}
      />

      <Story stagger={STAGGER_MS}>
        <Lead>{rich(COPY.lead)}</Lead>

        {/* the pull quote hangs beside the first paragraph after the lead */}
        {COPY.paragraphs.flatMap((paragraph, i) => [
          <Para key={paragraph}>{rich(paragraph)}</Para>,
          ...(i === 0 && COPY.pullQuote
            ? [
                <PullQuote key="pull-quote">
                  <QuoteRule origin="left" duration={700} delay={120} />
                  <p>{rich(COPY.pullQuote)}</p>
                </PullQuote>,
              ]
            : []),
        ])}
      </Story>
    </Chapter>
  );
}

/* ---- Layout --------------------------------------------------------------- */
/* < 760px: one column, the pull-quote between paragraphs two and three.
   ≥ 760px: pull-quote margin + prose. */

const Story = styled(FadeUpGroup)`
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  row-gap: 1.25em;

  /* the quote margin never gets narrower than its longest word */
  @media (min-width: 760px) {
    grid-template-columns: minmax(190px, 1fr) minmax(0, 60ch);
    column-gap: clamp(32px, 4vw, 56px);
  }

  @media (min-width: 1100px) {
    grid-template-columns: minmax(190px, 1fr) minmax(0, 60ch) minmax(0, 0.72fr);
  }
`;

const Para = styled.p`
  ${bodyText}

  @media (min-width: 760px) {
    grid-column: 2;
  }
`;

/** The opening paragraph: the same column, a step larger and in full ink */
const Lead = styled.p`
  ${bodyText}
  font-family: var(--font-serif-display);
  font-variation-settings: var(--fr-text);
  font-size: clamp(20px, 0.6vw + 17px, 25px);
  font-weight: 380;
  letter-spacing: -0.008em;
  line-height: 1.42;
  color: var(--ink);
  text-wrap: pretty;

  @media (min-width: 760px) {
    grid-column: 2;
  }
`;

const PullQuote = styled.aside`
  --num-weight: 460;
  margin: 0.4em 0 0.6em;
  padding-left: clamp(0px, 6vw, 48px);

  p {
    margin: 14px 0 0;
    font-family: var(--font-serif-display);
    font-style: italic;
    font-variation-settings: var(--fr-text);
    font-size: clamp(22px, 0.9vw + 16px, 28px);
    font-weight: 360;
    letter-spacing: -0.005em;
    line-height: 1.32;
    text-wrap: balance;
    color: var(--ink);
  }

  @media (min-width: 760px) {
    grid-column: 1;
    /* hangs beside paragraphs two and three without stretching either row */
    grid-row: 2 / span 2;
    align-self: start;
    margin: 0.35em 0 0;
    padding-left: 0;
  }
`;

const QuoteRule = styled(DrawOnLine)`
  width: 100%;
  height: 1px;
  background: var(--rose);
`;
