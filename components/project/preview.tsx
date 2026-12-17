import { m } from "framer-motion";
import Image from "next/image";
import styled from "styled-components";
import { StrippedLink } from "../generics";
import type { ProjectProps, ProjectStyleProps } from ".";

export const ProjectPreviewImage = styled(Image)`
  display: block;
  border: none;
  background: none;
  border-radius: var(--r-xs);
`;

type ProjectPreviewProps = ProjectProps & ProjectStyleProps & { href: string };
export function ProjectPreview({ preview: Component, background, href }: ProjectPreviewProps) {
  return (
    <StrippedLink passHref href={href}>
      <ProjectPreviewContainer background={background}>
        <PreviewContent>
          <Component />
        </PreviewContent>
      </ProjectPreviewContainer>
    </StrippedLink>
  );
}

/* Image-card hover (spec §5.3): lift, plus a pre-painted glow faded in (never animate box-shadow) */
const ProjectPreviewContainer = styled.div<ProjectStyleProps>`
  position: relative;
  background: ${(props) => props.background};
  cursor: pointer;
  border-radius: var(--r-lg);
  width: 100%;
  box-shadow: var(--surface-shadow);
  transition: transform 420ms var(--ease-silk);

  &::after {
    content: "";
    position: absolute;
    inset: 0;
    border-radius: inherit;
    box-shadow: 0 18px 40px -20px var(--glow-rose);
    opacity: 0;
    pointer-events: none;
    transition: opacity var(--dur-hover) var(--ease-silk);
  }

  @media (hover: hover) {
    &:hover::after {
      opacity: 1;
    }
  }

  @media (hover: hover) and (prefers-reduced-motion: no-preference) {
    &:hover {
      transform: translateY(-4px);
    }
  }
`;

const PreviewContent = styled(m.div)`
  padding: 1.5em 2em 2em 2em;
  width: 100%;
  z-index: 2;

  h1 {
    color: white;
  }
`;
