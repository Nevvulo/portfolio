import { m } from "framer-motion";
import styled from "styled-components";

export const Title = styled(m.h1)`
  display: block;
  color: var(--ink);
  font-family: var(--font-serif-display);
  font-variation-settings: var(--fr-title);
  font-weight: 600;
  line-height: clamp(32px, 6vmax, 72px);
  font-size: clamp(32px, 6vmax, 72px);
  margin-bottom: 0px;
  margin-top: 0px;
  letter-spacing: -0.025em;
`;

export const Subtitle = styled(m.h2)`
  font-family: var(--font-sans);
  letter-spacing: -0.003em;
  color: var(--ink-muted);
  font-weight: 400;
  font-size: max(16px, 2.5vh);
  margin-top: max(4px, 2vh);
`;
