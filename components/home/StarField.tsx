"use client";

import styled, { keyframes } from "styled-components";

/**
 * The landing page's star dust: the old speckle tile (pearl specks in dark,
 * rose in light) plus a scattering of tiny four-point twinkles. It lives in the
 * page, not the viewport, so it scrolls with the content over the fixed lava,
 * and it sits outside the intro's ZoomStage so the camera pulls back past it.
 * Positions are a fixed list (never random) so server and client agree.
 */

interface Twinkle {
  /** % of the field's width / height */
  x: number;
  y: number;
  /** px */
  size: number;
  /** loop length and phase, s */
  duration: number;
  delay: number;
}

const TWINKLES: readonly Twinkle[] = [
  { x: 6, y: 2.4, size: 7, duration: 7.2, delay: -1.1 },
  { x: 27, y: 1.1, size: 5, duration: 8.6, delay: -4.3 },
  { x: 71, y: 3.6, size: 8, duration: 6.4, delay: -2.2 },
  { x: 92, y: 6.8, size: 5, duration: 9.1, delay: -6.0 },
  { x: 49, y: 9.5, size: 6, duration: 7.8, delay: -0.4 },
  { x: 14, y: 13.2, size: 5, duration: 8.2, delay: -5.1 },
  { x: 83, y: 16.9, size: 7, duration: 6.9, delay: -3.4 },
  { x: 38, y: 22.7, size: 5, duration: 9.4, delay: -7.2 },
  { x: 95, y: 28.3, size: 6, duration: 7.5, delay: -2.8 },
  { x: 4, y: 33.8, size: 6, duration: 8.8, delay: -1.9 },
  { x: 61, y: 39.1, size: 5, duration: 6.6, delay: -4.7 },
  { x: 24, y: 47.6, size: 7, duration: 8.0, delay: -0.9 },
  { x: 88, y: 53.4, size: 5, duration: 9.3, delay: -5.6 },
  { x: 45, y: 61.2, size: 6, duration: 7.1, delay: -3.0 },
  { x: 9, y: 68.5, size: 5, duration: 8.5, delay: -6.4 },
  { x: 76, y: 74.9, size: 7, duration: 6.8, delay: -1.5 },
  { x: 33, y: 83.7, size: 5, duration: 9.0, delay: -4.0 },
  { x: 64, y: 92.3, size: 6, duration: 7.6, delay: -2.5 },
];

export function StarField() {
  return (
    <Field aria-hidden="true">
      {TWINKLES.map((star) => (
        <Star
          key={`${star.x}-${star.y}`}
          style={{
            left: `${star.x}%`,
            top: `${star.y}%`,
            width: star.size,
            height: star.size,
            animationDuration: `${star.duration}s`,
            animationDelay: `${star.delay}s`,
          }}
        />
      ))}
    </Field>
  );
}

/* The sparkle glyph (same path as decor/Sparkle), used as a mask */
const SPARKLE_MASK = `url("data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M12 0C12.9 6.6 17.4 11.1 24 12C17.4 12.9 12.9 17.4 12 24C11.1 17.4 6.6 12.9 0 12C6.6 11.1 11.1 6.6 12 0Z"/></svg>',
)}")`;

const twinkle = keyframes`
  0%, 100% {
    opacity: 0.12;
    scale: 0.6;
    rotate: 0deg;
  }
  50% {
    opacity: 0.75;
    scale: 1;
    rotate: 20deg;
  }
`;

const Field = styled.div`
  --star-ink: #fff3fa;
  --star-glint: #ffe3f1;

  position: absolute;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
  /* fade out before the colophon so the footer sits on clean lava */
  mask-image: linear-gradient(to bottom, #000 0%, #000 82%, transparent 100%);
  -webkit-mask-image: linear-gradient(to bottom, #000 0%, #000 82%, transparent 100%);
  transition: opacity 1.4s var(--ease-silk) 0.5s;

  html[data-theme="light"] & {
    --star-ink: #b8487f;
    --star-glint: #c25a8f;
  }

  /* hidden under the intro veil, then washes in as the camera pulls back */
  html.intro-pending & {
    opacity: 0;
    transition: none;
  }

  /* the speckle tile, tinted through its alpha */
  &::before {
    content: "";
    position: absolute;
    inset: 0;
    background: var(--star-ink);
    mask: url("/speckle.png") 0 0 / 320px 320px repeat;
    -webkit-mask: url("/speckle.png") 0 0 / 320px 320px repeat;
  }
`;

const Star = styled.span`
  position: absolute;
  translate: -50% -50%;
  background: var(--star-glint);
  mask: ${SPARKLE_MASK} center / contain no-repeat;
  -webkit-mask: ${SPARKLE_MASK} center / contain no-repeat;
  opacity: 0.12;
  scale: 0.6;
  animation: ${twinkle} 8s var(--ease-sway) infinite both;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
    opacity: 0.4;
    scale: 0.85;
  }
`;
