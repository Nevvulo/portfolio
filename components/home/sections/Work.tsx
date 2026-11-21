"use client";

import type { CSSProperties } from "react";
import styled, { css, keyframes } from "styled-components";
import { SectionHeader } from "@/components/editorial/SectionHeader";
import { Magnetize } from "@/components/effects/Magnetize";
import { LoadingBox } from "@/components/generics/loading-box";
import { FadeUpGroup } from "@/components/motion/FadeUp";
import { FeaturedProjectCard } from "@/components/project/featured-project";
import { DECOR_ROTATIONS, STAGGER, TILE_POP_ORDER } from "@/constants/motion";
import { ROUTES } from "@/constants/routes";
import type { Project } from "@/src/db/types";
import { HomeSection, WideColumn } from "./layout";

export type WorkProps = {
  /** Unloan, Flux and Compass (in that formation) */
  featuredProjects: Project[];
  /** The software & games gallery; null while it has not loaded */
  compactProjects: any[] | null;
};

/**
 * Work (structure A, spec §8): the three featured cards, then the software &
 * games tiles — no boxes, sticker icons with a fixed resting tilt that pop in
 * out of order (§7.6).
 */
export function Work({ featuredProjects, compactProjects }: WorkProps) {
  const lead = featuredProjects[0];
  const flux = featuredProjects.find((p) => p.slug === "flux");
  const compass = featuredProjects.find((p) => p.slug === "compass");

  return (
    <HomeSection>
      <WideColumn>
        <SectionHeader
          title="work"
          lede="7+ years building for banks, schools and startups."
          link={{ href: ROUTES.WORK.ROOT, label: "the whole timeline →" }}
        />

        {featuredProjects.length === 0 ? (
          // Loading placeholders in the same formation as the loaded state
          <WorkGrid stagger={90} variant="lift">
            <WorkCardSkeleton $featured />
            <WorkCardSkeleton />
            <WorkCardSkeleton $small />
          </WorkGrid>
        ) : (
          <WorkGrid stagger={90} variant="lift">
            {/* Featured current work - Unloan */}
            {lead && (
              <Magnetize shimmer>
                <FeaturedProjectCard project={lead} href={`/work?expand=${lead.slug}`} />
              </Magnetize>
            )}
            {/* Side cards - Flux then Compass */}
            {flux && (
              <Magnetize shimmer>
                <FeaturedProjectCard project={flux} href="/work?expand=flux" isSmaller />
              </Magnetize>
            )}
            {compass && (
              <Magnetize shimmer>
                <FeaturedProjectCard project={compass} href="/work?expand=compass" isSmallest />
              </Magnetize>
            )}
          </WorkGrid>
        )}

        {/* Projects (software & games): compact tiles, 4 across, up to 2 rows */}
        <SideQuests>
          <SectionHeader
            as="h3"
            title="software & games"
            link={{ href: ROUTES.PROJECTS, label: "see them all →" }}
          />
          {/* Every tile keeps its own beat in the pop order: 12 × 40ms still
              lands inside the block cap of 8 × 70ms */}
          <TilesGrid
            pattern="order"
            order={TILE_POP_ORDER}
            stagger={STAGGER.tiles}
            maxSteps={TILE_POP_ORDER.length}
            variant="lift"
            size="sm"
          >
            {!compactProjects
              ? Array.from({ length: 6 }).map((_, i) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: fixed-length skeleton row
                  <TileSkeleton key={i} />
                ))
              : compactProjects.slice(0, 8).map((sw, i) => {
                  const accent: string = sw.accentColor ?? "var(--lilac)";
                  const isGame = sw.type === "game";
                  const isComingSoon = sw.status === "coming-soon";
                  const getHref = () => {
                    if (sw.openExternally) {
                      if (isGame && sw.links?.roblox) return sw.links.roblox;
                      if (sw.links?.website) return sw.links.website;
                      if (sw.links?.github) return sw.links.github;
                    }
                    // no detail pages: without an outside link the tile is plain
                    return undefined;
                  };
                  const href = getHref();
                  const isExternal = href?.startsWith("http");
                  const rest = DECOR_ROTATIONS[i % DECOR_ROTATIONS.length] ?? 0;
                  return (
                    <Tile
                      key={sw.id}
                      $comingSoon={isComingSoon}
                      href={isComingSoon ? undefined : href}
                      target={isExternal ? "_blank" : undefined}
                      rel={isExternal ? "noopener noreferrer" : undefined}
                      style={{ "--rest": `${rest}deg` } as CSSProperties}
                    >
                      <TileIconSlot>
                        <TileIcon
                          $accent={accent}
                          $letter={!sw.logoUrl}
                          $comingSoon={isComingSoon}
                        >
                          {sw.logoUrl ? (
                            <img src={sw.logoUrl} alt={sw.name} />
                          ) : (
                            <span>{sw.name.charAt(0)}</span>
                          )}
                        </TileIcon>
                        {isComingSoon && <SoonTag>soon!</SoonTag>}
                      </TileIconSlot>
                      <TileMeta>
                        <TileName>{sw.name}</TileName>
                        <TileType>{sw.type}</TileType>
                      </TileMeta>
                    </Tile>
                  );
                })}
          </TilesGrid>
        </SideQuests>
      </WideColumn>
    </HomeSection>
  );
}

// ---------------------------------------------------------------------------
// Featured cards
// ---------------------------------------------------------------------------

/** Lead card on the left spanning both rows; Flux over Compass on the right */
const WorkGrid = styled(FadeUpGroup)`
  display: grid;
  grid-template-columns: 1.5fr 1fr;
  gap: 1rem;

  & > *,
  & > .mag-wrap > * {
    align-self: start;
    min-width: 0;
  }

  & > :first-child,
  & > .mag-wrap:first-child > * {
    grid-row: span 2;
  }

  @media (max-width: 900px) {
    grid-template-columns: 1fr;

    & > :first-child,
    & > .mag-wrap:first-child > * {
      grid-row: auto;
    }
  }
`;

const WorkCardSkeleton = styled(LoadingBox)<{ $featured?: boolean; $small?: boolean }>`
  border-radius: var(--r-lg);
  min-height: ${(props) => (props.$featured ? "350px" : props.$small ? "140px" : "280px")};

  @media (max-width: 900px) {
    min-height: ${(props) => (props.$featured ? "240px" : props.$small ? "100px" : "150px")};
  }
`;

// ---------------------------------------------------------------------------
// Software & games tiles (spec §7.6)
// ---------------------------------------------------------------------------

const SideQuests = styled.div`
  margin-top: clamp(80px, 9vw, 120px);
`;

/* Four across: wide enough that no project name is cut off */
const TilesGrid = styled(FadeUpGroup)`
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 22px 18px;

  @media (max-width: 900px) {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }

  @media (max-width: 600px) {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  @media (max-width: 420px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
`;

const TileIconSlot = styled.span`
  position: relative;
  flex: none;
  display: inline-flex;
`;

/** Each icon pops in after its tile: scale .6 → 1, tilt (rest − 12°) → rest */
const iconPop = keyframes`
  from {
    scale: 0.6;
    rotate: calc(var(--rest, 0deg) - 12deg);
  }
  to {
    scale: 1;
    rotate: var(--rest, 0deg);
  }
`;

const TileIcon = styled.span<{ $accent: string; $letter: boolean; $comingSoon: boolean }>`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border-radius: var(--r-sm);
  overflow: hidden;
  /* die-cut sticker ring; a static shadow */
  box-shadow:
    0 0 0 3px var(--sticker-ring),
    0 6px 14px -6px rgba(20, 6, 24, 0.45);
  background: color-mix(in srgb, ${(p) => p.$accent} ${(p) => (p.$letter ? "18%" : "13%")}, transparent);
  color: ${(p) => p.$accent};
  font-family: var(--font-serif-display);
  font-size: 18px;
  font-weight: 600;
  line-height: 1;
  rotate: var(--rest, 0deg);
  transition: transform var(--dur-petal) var(--ease-petal);

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  html[data-theme="light"] & {
    box-shadow:
      0 0 0 3px var(--sticker-ring),
      0 6px 14px -6px rgba(150, 50, 110, 0.3);
  }

  ${(p) =>
    p.$comingSoon &&
    css`
      filter: saturate(0.4);
      opacity: 0.7;
    `}

  @media (prefers-reduced-motion: no-preference) {
    html.reveal-ready [data-reveal-group].is-in & {
      animation: ${iconPop} var(--dur-petal) var(--ease-petal) both;
      animation-delay: calc(var(--rdel, 0ms) + 120ms);
    }
  }
`;

const SoonTag = styled.span`
  position: absolute;
  top: -9px;
  right: -16px;
  font-family: var(--font-hand);
  font-variation-settings: var(--hand-axes);
  font-size: 12px;
  font-weight: 500;
  line-height: 1;
  color: var(--honey);
  rotate: 6deg;
  white-space: nowrap;
  pointer-events: none;
`;

const TileMeta = styled.span`
  display: flex;
  flex-direction: column;
  min-width: 0;
  gap: 3px;
`;

const TileName = styled.span`
  position: relative;
  align-self: flex-start;
  max-width: 100%;
  font-family: var(--font-sans);
  font-size: 14px;
  font-weight: 600;
  letter-spacing: -0.005em;
  line-height: 1.25;
  color: var(--ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;

  /* rosewater underline sweep on hover */
  &::after {
    content: "";
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    height: 2px;
    border-radius: 2px;
    background: var(--grad-rosewater);
    transform: scaleX(0);
    transform-origin: left center;
    transition: transform var(--dur-hover) var(--ease-silk);
  }
`;

const TileType = styled.span`
  font-family: var(--font-serif-display);
  font-style: italic;
  font-variation-settings: var(--fr-text);
  font-size: 13.5px;
  font-weight: 400;
  line-height: 1.2;
  text-transform: lowercase;
  color: var(--ink-faint);
`;

const Tile = styled.a<{ $comingSoon?: boolean }>`
  display: flex;
  align-items: center;
  gap: 14px;
  min-width: 0;
  padding: 10px;
  border-radius: var(--r-md);
  text-decoration: none;
  color: inherit;
  cursor: ${(props) => (props.$comingSoon ? "default" : "pointer")};
  pointer-events: ${(props) => (props.$comingSoon ? "none" : "auto")};

  @media (hover: hover) {
    &:hover ${TileIcon} {
      transform: translateY(-3px) rotate(-6deg);
    }

    &:hover ${TileName}::after {
      transform: scaleX(1);
    }

    /* the sticker presses in from its hover pose (no swing back upright),
       briefly and on silk, so nothing overshoots */
    &:active ${TileIcon} {
      transform: translateY(-2px) rotate(-6deg) scale(0.96);
      transition: transform var(--dur-press) var(--ease-silk);
    }
  }

  &:focus-visible ${TileName}::after {
    transform: scaleX(1);
  }

  /* a tap presses the sticker in where it rests, and it settles back on
     silk (touch never sees the petal hover pop) */
  @media (hover: none) {
    ${TileIcon} {
      transition: transform var(--dur-hover) var(--ease-silk);
    }

    &:active ${TileIcon} {
      transform: scale(0.96);
      transition: transform var(--dur-press) var(--ease-silk);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    ${TileIcon} {
      transition: none;
    }

    &:hover ${TileIcon},
    &:active ${TileIcon} {
      transform: none;
    }
  }
`;

const TileSkeleton = styled(LoadingBox)`
  height: 60px;
  border-radius: var(--r-md);
`;
