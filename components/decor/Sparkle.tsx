"use client";

import type { CSSProperties } from "react";
import { useReveal } from "@/components/motion/reveal";

export type SparkleTone = "rose" | "honey" | "lilac" | "pearl" | "current";

export type SparkleProps = {
  /** px (8–14 in UI), or "inline" for 0.7em */
  size?: number | "inline";
  tone?: SparkleTone;
  /** Pop in (scale 0 → 1, rotate -30deg → 0, 520ms petal) when it reveals */
  pop?: boolean | { delay: number };
  /** Idle twinkle loop; at most one twinkling sparkle per viewport */
  twinkle?: boolean;
  className?: string;
  style?: CSSProperties;
};

const TONE: Record<SparkleTone, string> = {
  rose: "var(--rose-fill)",
  honey: "var(--honey-fill)",
  lilac: "var(--lilac)",
  pearl: "color-mix(in srgb, var(--ink) 86%, var(--rose-fill))",
  current: "currentColor",
};

export const SPARKLE_PATH =
  "M12 0C12.9 6.6 17.4 11.1 24 12C17.4 12.9 12.9 17.4 12 24C11.1 17.4 6.6 12.9 0 12C6.6 11.1 11.1 6.6 12 0Z";

/**
 * The site's one star motif (spec §7.9) — never the raw ✦ character in UI.
 * Budget: at most 3 visible per viewport, at most 1 twinkling. Pop and twinkle
 * are CSS (styles/motion.css) and are static under reduced motion; without JS
 * the sparkle simply sits at rest.
 */
export function Sparkle({
  size = 12,
  tone = "rose",
  pop,
  twinkle,
  className,
  style,
}: SparkleProps) {
  // Only a popping sparkle waits for its reveal; the observer is skipped otherwise
  const ref = useReveal<HTMLSpanElement>();
  const dimension = size === "inline" ? "0.7em" : `${size}px`;
  const popDelay = typeof pop === "object" ? pop.delay : 0;

  return (
    <span
      ref={pop ? ref : undefined}
      aria-hidden="true"
      className={className}
      data-sparkle=""
      data-pop={pop ? "" : undefined}
      data-twinkle={twinkle ? "" : undefined}
      style={
        {
          width: dimension,
          height: dimension,
          color: TONE[tone],
          "--pop-delay": `${popDelay}ms`,
          ...style,
        } as CSSProperties
      }
    >
      <svg viewBox="0 0 24 24" focusable="false" aria-hidden="true">
        <path d={SPARKLE_PATH} fill="currentColor" />
      </svg>
    </span>
  );
}
