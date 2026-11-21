"use client";

import type { CSSProperties } from "react";
import styled from "styled-components";
import { useReveal } from "@/components/motion/reveal";

export type WashiTapeProps = {
  /** px (default 64); the tape is always 18px tall */
  width?: number;
  /** Resting tilt in degrees (default -8) */
  rotate?: number;
  className?: string;
  /** Position it here; `--draw-delay` (e.g. "1500ms") times its entrance */
  style?: CSSProperties;
};

/**
 * A strip of washi tape (spec §7.9; /info only, at most 2): translucent rose
 * with a faint diagonal weave and zig-zag torn ends. It lays itself down
 * left-to-right (`scale: 0 1 → 1`, 300ms silk) when it reveals.
 */
export function WashiTape({ width = 64, rotate = -8, className, style }: WashiTapeProps) {
  const ref = useReveal<HTMLSpanElement>();
  return (
    <Tape
      ref={ref}
      aria-hidden="true"
      className={className}
      data-draw="line"
      data-draw-origin="left"
      style={
        {
          width: `${width}px`,
          rotate: `${rotate}deg`,
          "--draw-dur": "300ms",
          ...style,
        } as CSSProperties
      }
    />
  );
}

/* Zig-zag ends: 3px-deep teeth every 6px down each short edge, plus the body */
const TEETH = "3px 6px";

const Tape = styled.span`
  display: block;
  height: 18px;
  background:
    repeating-linear-gradient(
      135deg,
      rgba(255, 255, 255, 0.25) 0 6px,
      transparent 6px 12px
    ),
    color-mix(in srgb, var(--rose-fill) 55%, transparent);
  -webkit-mask:
    conic-gradient(from 45deg at 0 50%, black 90deg, transparent 0) left / ${TEETH} repeat-y,
    conic-gradient(from 225deg at 100% 50%, black 90deg, transparent 0) right / ${TEETH} repeat-y,
    linear-gradient(black 0 0) center / calc(100% - 6px) 100% no-repeat;
  mask:
    conic-gradient(from 45deg at 0 50%, black 90deg, transparent 0) left / ${TEETH} repeat-y,
    conic-gradient(from 225deg at 100% 50%, black 90deg, transparent 0) right / ${TEETH} repeat-y,
    linear-gradient(black 0 0) center / calc(100% - 6px) 100% no-repeat;
  pointer-events: none;
`;
