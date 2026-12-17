import styled from "styled-components";

/**
 * Full-screen film grain. Uses a pre-baked tiling noise PNG for performance
 * (SVG feTurbulence is very slow on Safari); each theme sets its strength
 * through `--grain-opacity`. Mounted once inside SiteBackdrop, where it covers
 * the backdrop (the backdrop's containment makes it the containing block).
 */
export function GrainOverlay({ className }: { className?: string }) {
  return <Noise className={className} aria-hidden="true" />;
}

const Noise = styled.div`
  position: fixed;
  inset: 0;
  pointer-events: none;
  background-image: url("/noise.png");
  background-repeat: repeat;
  background-size: 100px 100px;
  opacity: var(--grain-opacity);
`;
