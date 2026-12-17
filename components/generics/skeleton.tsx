import styled, { keyframes } from "styled-components";

interface SkeletonProps {
  height?: number;
  marginBottom?: number;
  marginTop?: number;
}

/** Styling-only props: never forwarded to the DOM */
const METRIC_PROPS = new Set(["height", "marginTop", "marginBottom"]);

/** Only the metrics a caller passes are emitted (never an invalid `undefinedpx`) */
const metrics = ({ height, marginTop, marginBottom }: SkeletonProps) => [
  height !== undefined && `height: ${height}px;`,
  marginTop !== undefined && `margin-top: ${marginTop}px;`,
  marginBottom !== undefined && `margin-bottom: ${marginBottom}px;`,
];

/* the sheen crosses the block once per beat (transform-only) */
const sheen = keyframes`
  from {
    transform: translateX(-100%);
  }
  to {
    transform: translateX(100%);
  }
`;

/**
 * Loading placeholder: a hairline-tinted block with a soft sheen sweeping
 * across it. The sheen is --glass-fill, lighter than the block in both modes.
 * Colours are CSS tokens, so it is right in both modes before hydration; the
 * sweep animates `transform` only.
 */
export const Skeleton = styled.div.withConfig({
  shouldForwardProp: (prop) => !METRIC_PROPS.has(prop),
})<SkeletonProps>`
  position: relative;
  overflow: hidden;
  ${metrics}
  background: var(--hairline);
  color: transparent;

  &::before {
    content: "";
    position: absolute;
    inset: 0;
    background: linear-gradient(
      100deg,
      transparent 20%,
      var(--glass-fill) 50%,
      transparent 80%
    );
    transform: translateX(-100%);
    animation: ${sheen} 2s var(--ease-sway) infinite;
    pointer-events: none;
  }

  @media (prefers-reduced-motion: reduce) {
    &::before {
      animation: none;
      opacity: 0;
    }
  }
`;
