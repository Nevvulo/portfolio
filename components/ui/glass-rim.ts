import { css } from "styled-components";

/**
 * The liquid-glass rim (spec §7.1, token --rim-grad): a 1px ring masked out
 * of a top-lit gradient, brightest along the top, fading down the sides with
 * a faint bottom bounce. Spread into a pseudo-element of a positioned box
 * whose own 1px border is transparent; `inset: -1px` lands the ring on that
 * border. Hidden under forced colors, where the real border takes over.
 */
export const glassRim = css`
  content: "";
  position: absolute;
  inset: -1px;
  border-radius: inherit;
  padding: 1px;
  background: var(--rim-grad);
  -webkit-mask:
    linear-gradient(#000 0 0) content-box,
    linear-gradient(#000 0 0);
  mask:
    linear-gradient(#000 0 0) content-box,
    linear-gradient(#000 0 0);
  -webkit-mask-composite: xor;
  mask-composite: exclude;
  pointer-events: none;

  @media (forced-colors: active) {
    display: none;
  }
`;
