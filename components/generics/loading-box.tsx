import styled from "styled-components";

/**
 * Shared loading placeholder for content sections.
 * Breathes ±30% opacity (1s fade out, 1s fade back) with a shimmer sweep.
 * Animates opacity/transform only so it stays on the compositor.
 */
export const LoadingBox = styled.div`
  position: relative;
  overflow: hidden;
  border-radius: var(--r-md);
  /* the same lit surface as the cards it stands in for, so nothing changes
     hue when the real content arrives */
  background: var(--surface);
  border: 1px solid var(--surface-border);
  box-shadow: var(--surface-shadow);
  animation: loadingBreathe 2s ease-in-out infinite;

  &::after {
    content: "";
    position: absolute;
    inset: 0;
    transform: translateX(-100%);
    background: linear-gradient(
      105deg,
      transparent 30%,
      var(--glass-fill) 50%,
      transparent 70%
    );
    animation: loadingShimmer 2.2s ease-in-out infinite;
  }

  @keyframes loadingBreathe {
    0%,
    100% {
      opacity: 1;
    }
    50% {
      opacity: 0.7;
    }
  }

  @keyframes loadingShimmer {
    from {
      transform: translateX(-100%);
    }
    to {
      transform: translateX(100%);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    animation: none;

    &::after {
      animation: none;
    }
  }
`;
