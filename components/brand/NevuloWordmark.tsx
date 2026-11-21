"use client";

import styled from "styled-components";
import { WORDMARK } from "./wordmark-data";

const INK_TOP = Math.min(...WORDMARK.pills.map((p) => p[1]));
const INK_BOTTOM = Math.max(...WORDMARK.pills.map((p) => p[1])) + WORDMARK.pillHeight;
const INK_LEFT = Math.min(...WORDMARK.pills.map((p) => p[0]));
const INK_RIGHT = Math.max(...WORDMARK.pills.map((p) => p[0] + p[2]));
/** Ink box of the word, in em of the equivalent Sixtyfour text */
const INK_H = (INK_BOTTOM - INK_TOP) / 1000;
const INK_W = (INK_RIGHT - INK_LEFT) / 1000;

export type NevuloWordmarkProps = {
  /** Announced as an image named "nevulo" unless decorative */
  decorative?: boolean;
  className?: string;
};

/**
 * "nevulo" as a vector: the wordmark's pills (public/brand/nevulo-wordmark-mask.svg)
 * as a CSS mask over --grad-wordmark, so it needs no font and is right in both
 * themes. It is sized by font-size exactly like the Sixtyfour text it replaces:
 * at 1em it is as tall and wide as that text's ink, and its bottom edge is the
 * text's baseline, so it can sit on a line of type with `align-items: baseline`.
 */
export function NevuloWordmark({ decorative, className }: NevuloWordmarkProps) {
  const a11y = decorative
    ? { "aria-hidden": true as const }
    : { role: "img", "aria-label": "nevulo" };
  return <Mark className={className} data-wordmark="" {...a11y} />;
}

const Mark = styled.span`
  display: inline-block;
  flex: none;
  width: ${INK_W.toFixed(4)}em;
  height: ${INK_H.toFixed(4)}em;
  /* the gradient is framed as it is on a 1em line of the text */
  background: var(--grad-wordmark) no-repeat;
  background-size: 100% ${(100 / INK_H).toFixed(2)}%;
  background-position: 0 ${((INK_TOP / 1000 / (1 - INK_H)) * 100).toFixed(2)}%;
  -webkit-mask: url("/brand/nevulo-wordmark-mask.svg") center / 100% 100% no-repeat;
  mask: url("/brand/nevulo-wordmark-mask.svg") center / 100% 100% no-repeat;

  @media (forced-colors: active) {
    forced-color-adjust: none;
    background: CanvasText;
  }
`;
