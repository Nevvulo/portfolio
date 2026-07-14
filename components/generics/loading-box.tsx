import styled from "styled-components";

/**
 * Shared loading placeholder for content sections.
 * Breathes ±30% opacity (1s fade out, 1s fade back) with a shimmer sweep.
 * Animates opacity/transform only so it stays on the compositor.
 */
export const LoadingBox = styled.div`
  position: relative;
  overflow: hidden;
  border-radius: 16px;
  background: ${(props) =>
    props.theme.background === "#fff"
      ? "linear-gradient(135deg, rgba(20, 18, 31, 0.06) 0%, rgba(20, 18, 31, 0.1) 100%)"
      : "linear-gradient(135deg, rgba(30, 25, 50, 0.55) 0%, rgba(20, 15, 35, 0.65) 100%)"};
  border: 1px solid
    ${(props) =>
      props.theme.background === "#fff" ? "rgba(20, 18, 31, 0.08)" : "rgba(255, 255, 255, 0.06)"};
  animation: loadingBreathe 2s ease-in-out infinite;

  &::after {
    content: "";
    position: absolute;
    inset: 0;
    transform: translateX(-100%);
    background: linear-gradient(
      105deg,
      transparent 30%,
      rgba(255, 255, 255, 0.05) 50%,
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
