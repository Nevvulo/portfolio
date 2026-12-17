"use client";

import Image from "next/image";
import styled, { css } from "styled-components";
import type { Project } from "@/src/db/types";
import GolfquestBanner from "../../assets/img/games/golfquest.png";
import FluxBanner from "../../assets/img/projects/banner/flux.png";
import UnloanBanner from "../../assets/img/projects/banner/unloan.png";
import { StrippedLink } from "../generics";

const projectBanners = {
  flux: FluxBanner,
  unloan: UnloanBanner,
  golfquest: GolfquestBanner,
} as const;

function getProjectBanner(slug: string) {
  return projectBanners[slug as keyof typeof projectBanners] || null;
}

function hasProjectBanner(slug: string): boolean {
  return slug in projectBanners;
}

interface FeaturedProjectCardProps {
  project: Project;
  href: string;
  isSmaller?: boolean;
  isSmallest?: boolean;
}

/**
 * Featured work card (spec §7.5 image card): the project's own banner and
 * brand gradient, white type over a plum corner shade. Lifts on hover with a
 * rose highlight border; the banner eases in slightly.
 */
export function FeaturedProjectCard({
  project,
  href,
  isSmaller = false,
  isSmallest = false,
}: FeaturedProjectCardProps) {
  const banner = getProjectBanner(project.slug);
  const hasBanner = hasProjectBanner(project.slug);

  return (
    <LinkWrapper href={href}>
      <Container
        $isSmaller={isSmaller}
        $isSmallest={isSmallest}
        data-compact={isSmallest || undefined}
      >
        {hasBanner && banner ? (
          <ImageWrapper>
            <Image
              src={banner}
              alt={`${project.name} project banner`}
              fill
              style={{ objectFit: "cover" }}
              priority
            />
          </ImageWrapper>
        ) : null}
        <ColorGradient $gradient={project.background} $fullCover={!hasBanner} />
        <DarkCornerOverlay $topLeft={isSmallest} />
        {/* Type sits on a photo in both modes, so it reads with dark tokens */}
        <ContentWrapper data-theme="dark">
          {project.logoUrl && project.logoWidth && project.logoHeight ? (
            project.logoIncludesName ? (
              // Logo includes name - show logo only
              <LogoImage
                src={project.logoUrl}
                width={Math.min(project.logoWidth, 160)}
                height={Math.min(project.logoHeight, 60)}
                alt={`${project.name} logo`}
                style={{ objectFit: "contain" }}
              />
            ) : (
              // Logo doesn't include name - show [image] [text] horizontally
              <LogoWithTitle>
                <LogoImage
                  src={project.logoUrl}
                  width={Math.min(project.logoWidth, 40)}
                  height={Math.min(project.logoHeight, 40)}
                  alt={`${project.name} logo`}
                  style={{ objectFit: "contain" }}
                />
                <ProjectName $compact={isSmallest}>{project.name}</ProjectName>
              </LogoWithTitle>
            )
          ) : (
            // No logo - show title only
            <ProjectName $compact={isSmallest}>{project.name}</ProjectName>
          )}
          <ProjectDescription>{project.shortDescription}</ProjectDescription>
        </ContentWrapper>
      </Container>
    </LinkWrapper>
  );
}

const ImageWrapper = styled.div`
  position: absolute;
  inset: 0;
  z-index: 0;

  img {
    z-index: 0 !important;
    transition: transform 600ms var(--ease-silk);
  }
`;

const Container = styled.div<{ $isSmaller?: boolean; $isSmallest?: boolean }>`
  position: relative;
  cursor: pointer;
  border-radius: var(--r-lg);
  width: 100%;
  /* the compact card grows with its text (a wrapped description would
     otherwise push the logo into the top edge); the photo cards stay fixed */
  ${(props) =>
    props.$isSmallest
      ? "min-height: 120px; display: flex; flex-direction: column; justify-content: center;"
      : `height: ${props.$isSmaller ? "280px" : "350px"};`}
  border: 1px solid var(--surface-border);
  box-shadow: var(--surface-shadow);
  overflow: hidden;
  isolation: isolate;

  /* photo-card rim: a top-lit inner edge over the photo, so the card reads
     as a lit object rather than a cut-out (painted before ::after) */
  &::before {
    content: "";
    position: absolute;
    inset: 0;
    z-index: 3;
    border-radius: inherit;
    box-shadow:
      inset 0 1px 0 rgba(255, 255, 255, 0.14),
      inset 0 0 0 1px rgba(255, 255, 255, 0.05);
    pointer-events: none;
  }

  /* rose highlight border, faded in on hover (box-shadow never animates) */
  &::after {
    content: "";
    position: absolute;
    inset: 0;
    z-index: 3;
    border-radius: inherit;
    border: 1px solid color-mix(in srgb, var(--rose) 55%, transparent);
    opacity: 0;
    transition: opacity var(--dur-hover) var(--ease-silk);
    pointer-events: none;
  }

  @media (max-width: 768px) {
    ${(props) =>
      props.$isSmallest ? "min-height: 120px;" : `height: ${props.$isSmaller ? "400px" : "450px"};`}
  }
`;

/* Lifts on hover and settles back more slowly; presses in briefly; a
   keyboard focus gets the same raised, lit state as hover */
const LinkWrapper = styled(StrippedLink)`
  display: block;
  width: 100%;
  border-radius: var(--r-lg);
  /* Owns both properties, and outranks Magnetize's injected .mag-move
     (translate only), so the lift keeps its transition while the magnet's
     drift keeps its slower, weightier follow */
  &,
  &.mag-move {
    transition:
      transform 640ms var(--ease-silk),
      translate 0.6s cubic-bezier(0.22, 1, 0.36, 1);
  }

  /* declared first so a press (below) wins over a focused lift */
  &:focus-visible {
    transform: translateY(-4px);
    outline-offset: 4px;
  }

  &:focus-visible ${Container}::after {
    opacity: 1;
  }

  @media (hover: hover) {
    &:hover {
      transform: translateY(-4px);
      transition-duration: 420ms, 0.6s;
    }

    &:hover ${Container}::after {
      opacity: 1;
    }

    &:hover ${ImageWrapper} img {
      transform: scale(1.03);
    }

    &:active {
      transform: translateY(-2px) scale(0.985);
      transition-duration: var(--dur-press), 0.6s;
    }
  }

  @media (hover: none) {
    &:active {
      transform: scale(0.98);
      transition-duration: var(--dur-press), 0.6s;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    &:hover,
    &:active,
    &:focus-visible {
      transform: none;
    }

    &:hover ${ImageWrapper} img {
      transform: none;
    }
  }
`;

const ColorGradient = styled.div<{ $gradient?: string; $fullCover?: boolean }>`
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  width: 100%;
  height: ${(props) => (props.$fullCover ? "100%" : "135%")};
  background: ${(props) => (props.$fullCover ? "none" : "rgba(20, 11, 23, 0.3)")};
  background-image: ${(props) => props.$gradient || "none"};
  -webkit-mask-image: ${(props) =>
    props.$fullCover ? "none" : "linear-gradient(180deg, transparent 0%, rgb(0, 0, 0) 100%)"};
  mask-image: ${(props) =>
    props.$fullCover ? "none" : "linear-gradient(180deg, transparent 0%, rgb(0, 0, 0) 100%)"};
  z-index: 1;
  pointer-events: none;
`;

/** Plum shade in the corner the copy sits in */
const cornerShade = (at: string) => css`
  background: radial-gradient(
    ellipse 130% 110% at ${at},
    rgba(20, 11, 23, 0.72) 0%,
    rgba(20, 11, 23, 0.56) 15%,
    rgba(20, 11, 23, 0.4) 30%,
    rgba(20, 11, 23, 0.2) 50%,
    rgba(20, 11, 23, 0.05) 70%,
    transparent 85%
  );
`;

const DarkCornerOverlay = styled.div<{ $topLeft?: boolean }>`
  position: absolute;
  inset: 0;
  ${({ $topLeft }) => cornerShade($topLeft ? "0% 0%" : "0% 100%")}
  z-index: 1;
  pointer-events: none;
`;

const ContentWrapper = styled.div`
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  padding: 1.5em 2em 2em 2em;
  z-index: 2;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  color: var(--ink);

  @media (max-width: 600px) {
    padding: 1.25em 1.5em 1.5em;
  }

  /* compact card: in flow, so it sets the card's height, with even padding */
  ${Container}[data-compact] & {
    position: relative;
    padding-block: 1.375em;
    gap: 0.375rem;

    @media (max-width: 600px) {
      padding-block: 1.25em;
    }
  }
`;

const LogoImage = styled(Image)`
  filter: drop-shadow(0px 2px 4px rgba(20, 11, 23, 0.5));
`;

const LogoWithTitle = styled.div`
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 0.75rem;
`;

/* Card title recipe (spec §7.5): Fraunces roman, SOFT 50 */
const ProjectName = styled.h3<{ $compact?: boolean }>`
  margin: 0;
  font-family: var(--font-serif-display);
  font-variation-settings: "SOFT" 50;
  font-size: ${(props) => (props.$compact ? "22px" : "28px")};
  font-weight: 560;
  letter-spacing: -0.015em;
  line-height: 1.1;
  color: var(--ink);
  text-shadow: 0 2px 6px rgba(20, 11, 23, 0.45);
`;

const ProjectDescription = styled.p`
  margin: 0;
  max-width: 52ch;
  font-family: var(--font-sans);
  font-size: 15px;
  line-height: 1.45;
  color: color-mix(in srgb, var(--ink) 88%, transparent);
  text-shadow: 0 1px 2px rgba(20, 11, 23, 0.5);
`;

// Legacy component for static game data (non-Convex)
interface FeaturedProjectPreviewProps {
  projectId: string;
  background: string;
  href: string;
  preview?: React.ComponentType;
}

export function FeaturedProjectPreview({
  projectId,
  background,
  href,
  preview: Preview,
}: FeaturedProjectPreviewProps) {
  const banner = getProjectBanner(projectId);

  return (
    <LinkWrapper href={href}>
      <Container>
        <ImageWrapper>
          <Image
            src={banner}
            alt={`${projectId} project banner`}
            fill
            style={{ objectFit: "cover" }}
            priority
          />
        </ImageWrapper>
        <ColorGradient $gradient={background} />
        <DarkCornerOverlay />
        <ContentWrapper data-theme="dark">{Preview && <Preview />}</ContentWrapper>
      </Container>
    </LinkWrapper>
  );
}
