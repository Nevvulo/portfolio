"use client";

import { DrawOnPath } from "@/components/motion/DrawOn";

export type HandArrowVariant = "down-right" | "down-left" | "right";

export type HandArrowProps = {
  variant: HandArrowVariant;
  /** ms before the shaft starts drawing */
  delay?: number;
  className?: string;
};

/**
 * Hand-drawn arrows (spec §7.4 / §11.6): 36×26, stroke 1.75, round caps,
 * --rose-fill. The shaft draws on first, then the two head strokes flick in.
 * "down-left" is "down-right" mirrored. At most 2 per page.
 */
const PATHS: Record<"down-right" | "right", { shaft: string; heads: [string, string] }> = {
  "down-right": {
    shaft: "M4 4 C14 6 26 12 32 22",
    heads: ["M32 22 L25 20", "M32 22 L31 15"],
  },
  right: {
    shaft: "M2 13 C12 6 22 6 33 12",
    heads: ["M33 12 L27 7", "M33 12 L27 17"],
  },
};

const SHAFT_MS = 420;
const HEAD_MS = 200;

export function HandArrow({ variant, delay = 0, className }: HandArrowProps) {
  const { shaft, heads } = PATHS[variant === "right" ? "right" : "down-right"];
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      className={className}
      width={36}
      height={26}
      viewBox="0 0 36 26"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{
        display: "inline-block",
        color: "var(--rose-fill)",
        flex: "none",
        overflow: "visible",
        transform: variant === "down-left" ? "scaleX(-1)" : undefined,
      }}
    >
      <DrawOnPath d={shaft} delay={delay} duration={SHAFT_MS} />
      <DrawOnPath d={heads[0]} delay={delay + SHAFT_MS - 60} duration={HEAD_MS} />
      <DrawOnPath d={heads[1]} delay={delay + SHAFT_MS} duration={HEAD_MS} />
    </svg>
  );
}
