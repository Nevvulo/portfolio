import { m } from "framer-motion";
import styled, { css } from "styled-components";
import { Container } from "../container";

/**
 * Legacy pill buttons (the detailed navbar). New code uses
 * `@/components/ui/Button`; these share its ghost recipe so nothing on the
 * site still paints the old dark gradient.
 */
const ghostPill = css`
  position: relative;
  text-decoration: none;
  cursor: pointer;
  margin: 0;
  outline-offset: 3px;
  font-family: var(--font-sans);
  font-weight: 600;
  letter-spacing: -0.005em;
  line-height: 1;
  color: var(--ink);
  background: transparent;
  border: 1px solid var(--hairline-strong);
  border-radius: var(--r-pill);
  transition:
    transform var(--dur-hover) var(--ease-silk),
    border-color var(--dur-micro) var(--ease-silk);

  /* faint rose wash; opacity-only */
  &::before {
    content: "";
    position: absolute;
    inset: 0;
    border-radius: inherit;
    background: var(--rose-fill);
    opacity: 0;
    transition: opacity var(--dur-micro) var(--ease-silk);
    pointer-events: none;
  }

  @media (hover: hover) {
    &:hover {
      transform: translateY(-2px);
      border-color: color-mix(in srgb, var(--rose) 60%, transparent);
    }

    &:hover::before {
      opacity: 0.06;
    }
  }

  &:active {
    transform: scale(0.97);
    transition-duration: var(--dur-press);
  }

  @media (prefers-reduced-motion: reduce) {
    &,
    &:hover,
    &:active {
      transform: none;
    }
  }
`;

export const Button = styled(m.button)`
  ${ghostPill}
  padding: 0.75em 1.5em;
  font-size: clamp(1rem, 1.4rem, 2rem);
`;

export const ButtonLink = styled.a`
  ${ghostPill}
  display: inline-block;
  white-space: nowrap;
  padding: 0.6em 1.2em;
  font-size: clamp(1rem, 1.2rem, 1.4rem);

  @media (max-width: 600px) {
    font-size: clamp(0.9rem, 1rem, 1.1rem);
    padding: 0.55em 1em;
  }

  @media (max-width: 500px) {
    font-size: clamp(0.85rem, 0.95rem, 1rem);
    padding: 0.5em 0.85em;
  }
`;

export const ButtonContainer = styled(Container)`
  display: flex;
  flex-wrap: wrap;
  flex-direction: row;
  justify-content: flex-start;
  align-items: center;
  width: 100%;
  margin-top: 2rem;
  gap: 1rem;

  @media (min-height: 768px) and (min-width: 768px) {
    gap: 1.25rem;
  }

  @media (max-width: 600px) {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 0.75rem;
    margin-top: 1.5rem;
  }

  @media (max-width: 468px) {
    margin-top: 1.25rem;
    gap: 0.6rem;
  }
`;
