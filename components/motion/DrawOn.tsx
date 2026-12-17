"use client";

import type { CSSProperties, SVGProps, TransitionEvent } from "react";
import { useReveal } from "./reveal";

/**
 * CSS-driven draw-ons (spec §11.5). Each element draws once it has scrolled
 * in AND every reveal scope around it (FadeUp, FadeUpGroup, RiseWords,
 * `data-reveal-scope`) has revealed, so a squiggle inside a heading waits
 * for the heading. The delay counts from the nearest reveal's own `--rdel`.
 * Without JS, and under reduced motion, they render fully drawn.
 */

const drawVars = (delay: number, duration: number) =>
  ({ "--draw-delay": `${delay}ms`, "--draw-dur": `${duration}ms` }) as CSSProperties;

export type DrawOnPathProps = SVGProps<SVGPathElement> & {
  /** ms */
  delay?: number;
  /** ms (default 800) */
  duration?: number;
};

/** A `<path pathLength=1>` that strokes itself on via stroke-dashoffset 1 → 0 */
export function DrawOnPath({
  delay = 0,
  duration = 800,
  style,
  onTransitionEnd,
  ...rest
}: DrawOnPathProps) {
  const ref = useReveal<SVGPathElement>();

  // Once drawn, drop the dash pattern so the stroke is guaranteed complete
  // even where a renderer scales dashes differently (non-scaling-stroke).
  const handleTransitionEnd = (event: TransitionEvent<SVGPathElement>) => {
    if (event.propertyName === "stroke-dashoffset") {
      event.currentTarget.setAttribute("data-draw-done", "");
    }
    onTransitionEnd?.(event);
  };

  return (
    <path
      ref={ref}
      pathLength={1}
      data-draw="path"
      style={{ ...drawVars(delay, duration), ...style }}
      onTransitionEnd={handleTransitionEnd}
      {...rest}
    />
  );
}

export type DrawOnLineProps = {
  /** Where the rule grows from (default left) */
  origin?: "left" | "center";
  /** ms */
  delay?: number;
  /** ms (default 700) */
  duration?: number;
  className?: string;
};

/**
 * A rule that grows `scale: 0 1 → 1`. Defaults to a 1px block in
 * currentColor; style it (height, colour, border) through `className`.
 */
export function DrawOnLine({
  origin = "left",
  delay = 0,
  duration = 700,
  className,
}: DrawOnLineProps) {
  const ref = useReveal<HTMLSpanElement>();
  return (
    <span
      ref={ref}
      aria-hidden="true"
      className={className}
      data-draw="line"
      data-draw-origin={origin}
      style={drawVars(delay, duration)}
    />
  );
}
