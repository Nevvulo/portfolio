"use client";

import { forwardRef, type HTMLAttributes } from "react";
import styled from "styled-components";

export type SkullMarkTone = "gradient" | "ink" | "muted";

export type SkullMarkProps = {
  /** Box size: px number or any CSS length (e.g. "1em", "clamp(...)") */
  size: number | string;
  tone?: SkullMarkTone;
  /** When set the mark is announced as an image; otherwise it's decorative */
  label?: string;
} & HTMLAttributes<HTMLSpanElement>;

const TONE_FILL: Record<SkullMarkTone, string> = {
  gradient: "var(--grad-wordmark)",
  ink: "var(--ink)",
  muted: "var(--ink-muted)",
};

/**
 * The Nevulo skull (the soft silhouette) as a CSS mask of /mask.svg, filled with a token so it
 * is correct in both themes without `invert(1)`.
 *
 * Structure: the outer `[data-skull]` box is the measured, sized element; the
 * inner `[data-skull-fill]` carries the paint and is the one to animate (nod,
 * breath) so transforms never disturb measurement.
 */
export const SkullMark = forwardRef<HTMLSpanElement, SkullMarkProps>(function SkullMark(
  { size, tone = "gradient", label, ...rest },
  ref,
) {
  const a11y = label ? { role: "img", "aria-label": label } : { "aria-hidden": true as const };
  return (
    <Box
      ref={ref}
      data-skull=""
      $size={typeof size === "number" ? `${size}px` : size}
      {...a11y}
      {...rest}
    >
      <Fill data-skull-fill="true" $fill={TONE_FILL[tone]} />
    </Box>
  );
});

const Box = styled.span<{ $size: string }>`
  position: relative;
  display: inline-block;
  flex: none;
  width: ${(p) => p.$size};
  height: ${(p) => p.$size};
  line-height: 0;
  vertical-align: middle;
`;

const Fill = styled.span<{ $fill: string }>`
  position: absolute;
  inset: 0;
  display: block;
  background: ${(p) => p.$fill};
  -webkit-mask: url("/mask.svg") center / contain no-repeat;
  mask: url("/mask.svg") center / contain no-repeat;
  /* the skull nod pivots on the jaw */
  transform-origin: 50% 90%;

  @media (forced-colors: active) {
    forced-color-adjust: none;
    background: CanvasText;
  }
`;
