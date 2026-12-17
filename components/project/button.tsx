import styled from "styled-components";
import { AnimatedButton } from "../generics/button";

/* The ghost pill (spec §7.1): hairline border, no backdrop-filter, lowercase */
export const ProjectButton = styled(AnimatedButton)`
  position: relative;
  width: auto;
  background: transparent;
  cursor: pointer;
  padding: 0 16px;
  min-height: 38px;
  display: inline-flex;
  align-items: center;
  font-family: var(--font-sans);
  font-weight: 600;
  font-size: 13.5px;
  letter-spacing: -0.005em;
  margin: 0.25em;
  border: 1px solid var(--hairline-strong);
  color: var(--ink);
  border-radius: var(--r-pill);
  text-decoration: none;
  text-transform: lowercase;
  z-index: 1;
  transition: border-color var(--dur-micro) var(--ease-silk);

  @media (hover: hover) {
    &:hover {
      border-color: color-mix(in srgb, var(--rose) 60%, transparent);
    }
  }
`;
