"use client";

import type { ReactNode } from "react";
import styled, { css } from "styled-components";
import { Annotation, StaticAnnotation } from "@/components/decor/Annotation";
import type { HandArrowVariant } from "@/components/decor/HandArrow";
import { Squiggle } from "@/components/decor/Squiggle";
import { FadeUp } from "@/components/motion/FadeUp";
import { Button } from "@/components/ui/Button";

export type SectionHeaderProps = {
  as?: "h2" | "h3";
  title: string;
  id?: string;
  /** Structure B: the exact word of `title` to underline with the Squiggle */
  squiggle?: string;
  /** Structure C: a handwritten note above the title */
  annotation?: string;
  annotationArrow?: HandArrowVariant;
  lede?: ReactNode;
  link?: { href: string; label: string; external?: boolean };
  /** "center" is for the support section only */
  align?: "start" | "center";
  /** Homepage peek: the annotation and title carry data-ripple instead of FadeUp */
  ripple?: boolean;
  /** For a styled(SectionHeader) override of one instance (e.g. its spacing) */
  className?: string;
};

/** Labels may arrive with their arrow ("read everything →"); the button draws its own */
const stripTrailingGlyph = (label: string) => label.replace(/\s*[→↗↓]\s*$/, "");

function titleWithSquiggle(title: string, word: string | undefined): ReactNode {
  if (!word) return title;
  const index = title.indexOf(word);
  if (index === -1) {
    if (process.env.NODE_ENV !== "production") {
      console.warn(`SectionHeader: squiggle word "${word}" is not in "${title}".`);
    }
    return title;
  }
  return (
    <>
      {title.slice(0, index)}
      <Squiggle>{word}</Squiggle>
      {title.slice(index + word.length)}
    </>
  );
}

/**
 * Section header (spec §7.4) in three structures — A: title-led; B: plus a
 * squiggle under one word; C: plus an annotation above. Adjacent sections
 * never share a structure. Left-aligned, 48px above the content; no kickers,
 * no numbering. The italic title sits over an upright, smaller, muted lede.
 */
export function SectionHeader({
  as = "h2",
  title,
  id,
  squiggle,
  annotation,
  annotationArrow,
  lede,
  link,
  align = "start",
  ripple = false,
  className,
}: SectionHeaderProps) {
  if (process.env.NODE_ENV !== "production" && squiggle && annotation) {
    console.warn(
      `SectionHeader "${title}": use a squiggle (structure B) or an annotation (structure C), not both.`,
    );
  }

  const heading = titleWithSquiggle(title, squiggle);
  const level = as === "h3" ? "h3" : "h2";

  return (
    <Root $align={align} className={className}>
      {annotation && (
        <AnnotationRow>
          {ripple ? (
            <StaticAnnotation arrow={annotationArrow} data-ripple="plain">
              {annotation}
            </StaticAnnotation>
          ) : (
            <Annotation arrow={annotationArrow}>{annotation}</Annotation>
          )}
        </AnnotationRow>
      )}

      {ripple ? (
        <RippleTitle as={level} id={id} $level={level} data-ripple="blur">
          {heading}
        </RippleTitle>
      ) : (
        <RevealTitle
          forwardedAs={level}
          id={id}
          $level={level}
          variant={level === "h2" ? "bloom" : "soft"}
          size={level === "h2" ? "md" : "sm"}
        >
          {heading}
        </RevealTitle>
      )}

      {link && (
        <LinkSlot $align={align}>
          <FadeUp size="sm" delay={120}>
            <Button
              variant="quiet"
              href={link.href}
              external={link.external}
              trailing={link.external ? "external" : "arrow"}
            >
              {stripTrailingGlyph(link.label)}
            </Button>
          </FadeUp>
        </LinkSlot>
      )}

      {lede && (
        <Lede forwardedAs="p" delay={80} $squiggle={Boolean(squiggle)}>
          {lede}
        </Lede>
      )}
    </Root>
  );
}

const Root = styled.header<{ $align: "start" | "center" }>`
  && {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    grid-template-areas:
      "annotation annotation"
      "title link"
      "lede lede";
    column-gap: 32px;
    margin: 0 0 48px;
    padding: 0;
  }

  ${(p) =>
    p.$align === "center" &&
    css`
      && {
        grid-template-columns: minmax(0, 1fr);
        grid-template-areas:
          "annotation"
          "title"
          "lede"
          "link";
        justify-items: center;
        text-align: center;
      }
    `}

  @media (max-width: 700px) {
    && {
      grid-template-columns: minmax(0, 1fr);
      grid-template-areas:
        "annotation"
        "title"
        "lede"
        "link";
    }
  }
`;

const AnnotationRow = styled.div`
  grid-area: annotation;
  margin-bottom: -4px;
`;

const titleStyles = css<{ $level: "h2" | "h3" }>`
  grid-area: title;
  align-self: last baseline;
  margin: 0;
  font-family: var(--font-serif-display);
  font-style: italic;
  /* house case (spec §3.3, §9.7) */
  text-transform: lowercase;
  color: var(--ink);
  text-wrap: balance;

  ${(p) =>
    p.$level === "h2"
      ? css`
          font-variation-settings: var(--fr-title);
          font-size: clamp(42px, 4.4vw + 18px, 84px);
          font-weight: 360;
          letter-spacing: -0.025em;
          line-height: 0.98;
        `
      : css`
          font-variation-settings: var(--fr-sub);
          font-size: clamp(24px, 1vw + 18px, 30px);
          font-weight: 480;
          letter-spacing: -0.012em;
          line-height: 1.15;
        `}
`;

const RevealTitle = styled(FadeUp)<{ $level: "h2" | "h3" }>`
  ${titleStyles}
`;

const RippleTitle = styled.h2<{ $level: "h2" | "h3" }>`
  ${titleStyles}
`;

const LinkSlot = styled.div<{ $align: "start" | "center" }>`
  grid-area: link;
  align-self: last baseline;
  justify-self: ${(p) => (p.$align === "center" ? "center" : "end")};

  ${(p) =>
    p.$align === "center" &&
    css`
      margin-top: 16px;
    `}

  @media (max-width: 700px) {
    justify-self: ${(p) => (p.$align === "center" ? "center" : "start")};
    margin-top: 16px;
  }
`;

/** Lede type (also the support header's): upright Fraunces at text optical
    size, a step down from the italic title so the two never compete */
export const ledeType = css`
  font-family: var(--font-serif-display);
  font-style: normal;
  font-variation-settings:
    "opsz" 24,
    "SOFT" 100,
    "WONK" 0;
  font-size: clamp(18px, 0.3vw + 16px, 21px);
  font-weight: 380;
  letter-spacing: -0.003em;
  line-height: 1.5;
  color: var(--ink-muted);
`;

/* 28px under a squiggle title, so the lede clears the drawn underline */
const Lede = styled(FadeUp)<{ $squiggle: boolean }>`
  grid-area: lede;
  max-width: 40ch;
  margin: ${(p) => (p.$squiggle ? "28px" : "20px")} 0 0;
  ${ledeType}
  text-wrap: pretty;
`;
