import { m } from "framer-motion";
import type React from "react";
import styled from "styled-components";
import { AnimatedContainer, Container } from "../container";
import { Link } from "../generics";

export const ProjectContainer = styled.div`
  padding: 0 1em;
  max-width: 650px;
  display: flex;
  align-items: flex-start;
  overflow-x: hidden;
  margin-left: auto;
  margin-right: auto;
  flex-direction: column;
  min-height: 100vh;
  width: 100%;

  @media (max-width: 768px) {
    padding: 0 0.5em;
    max-width: 100%;
    min-height: calc(100vh - 120px);
  }

  @media (max-width: 468px) {
    padding: 0 0.25em;
  }
`;

export const ProjectContentContainer = styled(Container)`
  border-radius: 8px;
  padding: 1em 0.25em;
  width: 100%;
  flex-direction: column !important;

  @media (max-width: 768px) {
    padding: 0.5em 0.125em;
  }

  @media (max-width: 468px) {
    padding: 0.25em 0;
  }
`;

export const ProjectContainerExpanded = styled(AnimatedContainer)`
  position: fixed;
  top: 0;
  z-index: 1;
  width: 100%;
  height: 100%;

  > div {
    margin: 0;
  }
`;

export const ProjectContent = styled(m.div)`
  padding: 1.5em 2em 2em 2em;
  overflow: hidden;
  z-index: 2;
  width: 100%;
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;

  h1 {
    color: white;
  }
`;

export const ProjectTitleContainer = styled(AnimatedContainer)`
  align-items: center;
  padding: 0.25em 0;
  margin-top: 2em;

  @media (max-width: 768px) {
    margin-top: 1em;
  }

  @media (max-width: 468px) {
    margin-top: 0.5em;
  }
`;

export const ProjectSubtitleContainer = styled(AnimatedContainer)`
  align-items: center;
  padding: 0.25em 0;
`;

/* Card-title recipe (spec §7.5): Fraunces roman, SOFT 50 */
export const ProjectTitle = styled(m.h1)`
  font-family: var(--font-serif-display);
  font-variation-settings: "SOFT" 50;
  font-weight: 560;
  letter-spacing: -0.02em;
  color: var(--ink);
  line-height: 1;
  font-size: 48px;
  margin-bottom: 8px;
  margin-top: 4px;
  margin-left: 4px;

  [aria-expanded="false"] {
    color: white;
  }

  @media (max-width: 468px) {
    font-size: 36px;
  }
`;

/* Lede recipe (spec §3.3): Fraunces italic */
export const ProjectSubtitle = styled(m.h2)`
  font-family: var(--font-serif-display);
  font-style: italic;
  font-variation-settings: var(--fr-text);
  font-weight: 360;
  color: ${(props) => props.color || "var(--ink-muted)"};
  font-size: clamp(18px, 0.6vw + 15px, 22px);
  letter-spacing: -0.005em;
  margin: 0;
  line-height: 1.38;
`;

/* H3 recipe (spec §3.3) */
export const ProjectContentHeader = styled(m.h3)`
  font-family: var(--font-serif-display);
  font-style: italic;
  font-variation-settings: var(--fr-sub);
  font-weight: 480;
  letter-spacing: -0.012em;
  line-height: 1.15;
  text-transform: lowercase;
  color: var(--ink);
  font-size: clamp(24px, 1vw + 18px, 30px);
  margin-top: 4px;
  margin-bottom: 2px;

  @media (max-width: 768px) {
    font-size: 24px;
    margin: 1em 0 0.5em 0;
  }

  @media (max-width: 468px) {
    font-size: 22px;
    margin: 0.75em 0 0.25em 0;
  }
`;

export const ProjectContentSubheader = styled(m.p)`
  font-family: var(--font-sans);
  font-weight: 600;
  color: var(--ink);
  font-size: 16px;
  margin-top: 4px;
  margin-bottom: 2px;
`;

/* Body recipe (spec §3.3) */
export const ProjectContentText = styled(m.p)`
  font-family: var(--font-sans);
  font-weight: 400;
  color: var(--ink-muted);
  font-size: clamp(16px, 0.2vw + 15.3px, 17.5px);
  letter-spacing: -0.003em;
  margin-top: 4px;
  line-height: 1.65;

  @media (max-width: 768px) {
    font-size: 15px;
    margin: 0.5em 0;
  }

  @media (max-width: 468px) {
    font-size: 14px;
    margin: 0.25em 0;
  }
`;

export const ProjectImage = m.img;

export const CloseButton = styled(Link)`
  position: absolute;
  top: 0px;
  background: color-mix(in srgb, var(--bg) 85%, transparent);
  border: 1px solid var(--hairline-strong);
  border-radius: 360px;
  right: 0px;
  margin-left: auto;
  width: 32px;
  height: 32px;
  font-size: 0;
  cursor: pointer;
  z-index: 2;

  :before,
  :after {
    position: absolute;
    top: 50%;
    left: 50%;
    width: 3px;
    height: 20px;
    background-color: var(--ink);
    transform: rotate(45deg) translate(-50%, -50%);
    transform-origin: top left;
    content: "";
  }

  :after {
    transform: rotate(-45deg) translate(-50%, -50%);
  }
`;

export interface ProjectStyleProps {
  background?: string;
  pointer?: boolean;
}

export interface Links {
  github?: string;
  website?: string;
}

export interface ProjectProps extends ProjectStyleProps {
  projectId: string;
  preview: React.FC;
  component: React.FC;
  maintained?: boolean;
  links?: Links;
}

export * from "./animated-project";
export * from "./badges";
export * from "./button";
export * from "./button-container";
export * from "./preview";
