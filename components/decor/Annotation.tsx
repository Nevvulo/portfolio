"use client";

import type { CSSProperties, HTMLAttributes, ReactNode } from "react";
import styled, { css } from "styled-components";
import { FadeUp } from "@/components/motion/FadeUp";
import { useIntroScope } from "@/components/motion/reveal";
import { HandArrow, type HandArrowVariant } from "./HandArrow";

export type AnnotationTone = "rose" | "ink";

export type AnnotationProps = {
  children: ReactNode;
  as?: "p" | "span" | "div";
  /** Optional hand-drawn arrow, drawn on 150ms after the annotation */
  arrow?: HandArrowVariant;
  /** Resting tilt in degrees (default -3); it enters from 5deg further */
  rotate?: number;
  /** rose everywhere except the homepage hero, which uses ink */
  tone?: AnnotationTone;
  immediate?: boolean;
  /** ms */
  delay?: number;
  className?: string;
};

/** The arrow starts drawing this long after the annotation reveals */
const ARROW_LAG_MS = 150;

function AnnotationContent({ arrow, children }: { arrow?: HandArrowVariant; children: ReactNode }) {
  const arrowNode = arrow ? (
    <ArrowSlot $variant={arrow}>
      <HandArrow variant={arrow} delay={ARROW_LAG_MS} />
    </ArrowSlot>
  ) : null;
  return (
    <>
      {arrow === "down-left" && arrowNode}
      <span>{children}</span>
      {arrow !== "down-left" && arrowNode}
    </>
  );
}

/**
 * Handwritten margin note (spec §7.4): Shantell Sans, lowercase, six words or
 * fewer, at most one per section. Enters as FadeUp sm while its tilt settles
 * from rest − 5deg to rest on the petal curve (styles/motion.css).
 */
export function Annotation({
  children,
  as = "p",
  arrow,
  rotate = -3,
  tone = "rose",
  immediate,
  delay = 0,
  className,
}: AnnotationProps) {
  return (
    <RevealNote
      forwardedAs={as}
      size="sm"
      immediate={immediate}
      delay={delay}
      className={className}
      data-annotation=""
      $tone={tone}
      style={{ "--anno-rot": `${rotate}deg` } as CSSProperties}
    >
      <AnnotationContent arrow={arrow}>{children}</AnnotationContent>
    </RevealNote>
  );
}

export type StaticAnnotationProps = Omit<AnnotationProps, "immediate" | "delay"> &
  Omit<HTMLAttributes<HTMLElement>, "children">;

/**
 * The same note without its own reveal, for elements whose entrance is
 * choreographed elsewhere — the homepage intro's `data-ripple` targets and the
 * hero annotation. Extra attributes (e.g. `data-ripple`) land on the note.
 *
 * The note is a reveal scope: its arrow waits for the note's own entrance.
 * During the intro that is the first frame of the Web Animation HomePage puts
 * on the note (or a wrapper), so create it in the same frame `intro-pending`
 * is removed; elsewhere it is the note scrolling in.
 */
export function StaticAnnotation({
  children,
  as = "p",
  arrow,
  rotate = -3,
  tone = "rose",
  style,
  ...rest
}: StaticAnnotationProps) {
  const scopeRef = useIntroScope<HTMLElement>();
  return (
    <StaticNote
      ref={scopeRef}
      as={as}
      $tone={tone}
      data-reveal-scope=""
      style={{ rotate: `${rotate}deg`, ...style }}
      {...rest}
    >
      <AnnotationContent arrow={arrow}>{children}</AnnotationContent>
    </StaticNote>
  );
}

const noteStyles = css<{ $tone: AnnotationTone }>`
  display: inline-flex;
  align-items: flex-start;
  gap: 6px;
  margin: 0;
  font-family: var(--font-hand);
  font-weight: 450;
  font-variation-settings: var(--hand-axes);
  font-size: clamp(15px, 0.5vw + 13px, 18px);
  line-height: 1.2;
  letter-spacing: 0;
  text-transform: lowercase;
  color: ${(p) => (p.$tone === "ink" ? "var(--ink)" : "var(--rose)")};
  transform-origin: left bottom;
`;

const RevealNote = styled(FadeUp)<{ $tone: AnnotationTone }>`
  ${noteStyles}
`;

const StaticNote = styled.p<{ $tone: AnnotationTone }>`
  ${noteStyles}
`;

const ArrowSlot = styled.span<{ $variant: HandArrowVariant }>`
  display: inline-flex;
  flex: none;
  /* the arrow hangs off the text line, pointing toward its subject */
  translate: 0 ${(p) => (p.$variant === "right" ? "-0.1em" : "0.55em")};
`;
