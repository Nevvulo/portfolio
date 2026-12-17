"use client";

import { ArrowUpRight, Boxes } from "lucide-react";
import Link from "next/link";
import { type CSSProperties, useEffect, useId, useLayoutEffect, useState } from "react";
import styled, { css, keyframes } from "styled-components";
import { Sparkle } from "@/components/decor/Sparkle";
import { FadeUp, useRevealRef } from "@/components/motion/FadeUp";
import { STAGGER } from "@/constants/motion";
import type { Software } from "@/src/db/types";

type TypeFilter = "all" | "app" | "tool" | "library" | "game" | "website" | "bot";

const TYPE_FILTERS: { key: TypeFilter; label: string }[] = [
  { key: "all", label: "all" },
  { key: "game", label: "games" },
  { key: "app", label: "apps" },
  { key: "tool", label: "tools" },
  { key: "library", label: "libraries" },
  { key: "website", label: "websites" },
];

/**
 * Only statuses that say something get a pill, in a text-safe token so they read
 * in both modes. "active" (nearly every project) and unknown statuses get none,
 * and "coming-soon" is the handwritten honey "soon!" tag (spec §7.6).
 */
type StatusTone = "lilac" | "ink-muted";

const STATUS_PILLS: Record<string, { label: string; tone: StatusTone }> = {
  beta: { label: "beta", tone: "lilac" },
  archived: { label: "archived", tone: "ink-muted" },
};

const COMING_SOON = "coming-soon";

/** A fixed locale, so the server and the browser print the same digits */
const numberFormat = new Intl.NumberFormat("en-AU");

/** The grid drops to one column at this width (ProjectGrid uses the same query) */
const ONE_COLUMN = "(max-width: 700px)";

interface SoftwareGalleryProps {
  software: Software[];
  /** Play the entrance on mount instead of on scroll (the gallery opens its page or panel) */
  immediate?: boolean;
  /** ms before the filters enter; the cards follow one step later */
  revealDelay?: number;
}

/**
 * Filterable grid of software/games projects. Shared by the /projects page and
 * the "Projects" view on the /work page so both stay sourced from the same data.
 * Colours come only from the CSS tokens, so it also reads correctly inside
 * /work's dark-locked subtree.
 */
export function SoftwareGallery({
  software,
  immediate = false,
  revealDelay = 0,
}: SoftwareGalleryProps) {
  const [filter, setFilter] = useState<TypeFilter>("all");
  // Cards a filter brings in fade rather than lift; cards already shown stay put
  const [hasFiltered, setHasFiltered] = useState(false);
  const filterName = useId();
  const columns = useGridColumns();
  // While the gallery opens, cards on screen join its entrance; after that,
  // each card lifts on its own as it scrolls in
  const [entering, setEntering] = useState(immediate);
  const gridDelay = revealDelay + STAGGER.block;

  useEffect(() => {
    if (!immediate) return;
    const timer = window.setTimeout(() => setEntering(false), gridDelay);
    return () => window.clearTimeout(timer);
  }, [immediate, gridDelay]);

  const filtered = software.filter((s) => filter === "all" || s.type === filter);
  // Projects with artwork get the big cards; the rest sit in a tighter grid
  // beneath, so a missing banner never becomes a large empty panel
  const showcased = filtered.filter(hasArtwork);
  const compact = filtered.filter((item) => !hasArtwork(item));

  /**
   * Diagonal steps (row + col) × 50ms behind the filters during the entrance,
   * like FadeUpGroup's `diagonal`; afterwards only the column offset, so a row
   * scrolling in lifts left to right.
   */
  const cardDelay = (index: number) => {
    const col = index % columns;
    if (!entering) return col * STAGGER.grid;
    const row = Math.floor(index / columns);
    return gridDelay + Math.min(row + col, STAGGER.maxSteps) * STAGGER.grid;
  };

  return (
    <>
      <FilterRow
        role="radiogroup"
        aria-label="Filter projects by type"
        size="sm"
        immediate={immediate}
        delay={revealDelay}
      >
        {TYPE_FILTERS.map((f) => {
          const checked = filter === f.key;
          return (
            <FilterChip key={f.key} $checked={checked}>
              <input
                type="radio"
                className="visually-hidden"
                name={filterName}
                value={f.key}
                checked={checked}
                onChange={() => {
                  setFilter(f.key);
                  setHasFiltered(true);
                }}
              />
              {/* hangs in the chip's left padding, so checking never changes a chip's width */}
              {checked && <ChipSparkle size={9} tone="rose" pop />}
              {f.label}
            </FilterChip>
          );
        })}
      </FilterRow>

      {filtered.length > 0 ? (
        <>
          {showcased.length > 0 && (
            <ProjectGrid>
              {showcased.map((item, index) => (
                <GalleryCard
                  key={item.id}
                  item={item}
                  delay={cardDelay(index)}
                  arrivedByFilter={hasFiltered}
                />
              ))}
            </ProjectGrid>
          )}
          {compact.length > 0 && (
            <CompactGrid $follows={showcased.length > 0}>
              {compact.map((item, index) => (
                <GalleryCard
                  key={item.id}
                  item={item}
                  delay={cardDelay(showcased.length + index)}
                  arrivedByFilter={hasFiltered}
                />
              ))}
            </CompactGrid>
          )}
        </>
      ) : hasFiltered ? (
        <EmptyStateFade>
          <EmptyContent />
        </EmptyStateFade>
      ) : (
        <EmptyState immediate={immediate} delay={gridDelay}>
          <EmptyContent />
        </EmptyState>
      )}
    </>
  );
}

/** A project with something to show in its banner (an image or its own background) */
const hasArtwork = (item: Software) => Boolean(item.bannerUrl || item.background);

/** The grid's column count, read from the same breakpoint as its CSS (2 until mounted) */
function useGridColumns(): number {
  const [columns, setColumns] = useState(2);

  // Layout effect: the corrected delays are committed before the reveal
  // observer reports which cards are on screen
  useLayoutEffect(() => {
    const query = window.matchMedia(ONE_COLUMN);
    const update = () => setColumns(query.matches ? 1 : 2);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  return columns;
}

/**
 * One grid cell. Cards present when the gallery opens lift in (FadeUp `lift`)
 * as they reach the viewport. A card brought in by a filter change only fades
 * (opacity, 200ms) when it is first seen: reveals never replay (spec §5.5).
 * Which of the two a card is gets decided once, when it mounts.
 */
function GalleryCard({
  item,
  delay,
  arrivedByFilter,
}: {
  item: Software;
  delay: number;
  arrivedByFilter: boolean;
}) {
  const [fadeOnly] = useState(arrivedByFilter);
  const fadeRef = useRevealRef<HTMLDivElement>();

  if (fadeOnly) {
    return (
      <CardFade ref={fadeRef}>
        <SoftwareCard item={item} />
      </CardFade>
    );
  }

  return (
    <CardReveal variant="lift" delay={delay}>
      <SoftwareCard item={item} />
    </CardReveal>
  );
}

function EmptyContent() {
  return (
    <>
      <EmptyIcon aria-hidden="true">
        <Boxes size={28} strokeWidth={1.5} />
      </EmptyIcon>
      <EmptyText>No projects in this category yet.</EmptyText>
    </>
  );
}

function SoftwareCard({ item }: { item: Software }) {
  const statusPill = STATUS_PILLS[item.status];
  const comingSoon = item.status === COMING_SOON;
  const isGame = item.type === "game";
  const links = item.links as Record<string, string> | null;
  const stats = item.stats as { players?: number; downloads?: number; stars?: number } | null;
  const techs = (item.technologies ?? []) as string[];
  const plats = (item.platforms ?? []) as string[];

  const getExternalUrl = () => {
    if (isGame && links?.roblox) return links.roblox;
    if (links?.website) return links.website;
    if (links?.github) return links.github;
    return null;
  };

  const externalUrl = getExternalUrl();
  // There are no project detail pages: a card links out when the project has
  // somewhere to go (its site, repo or Roblox page) and is plain otherwise
  const href = externalUrl;
  const isExternal = Boolean(href);

  // Numbers sit in a sentence rather than a stat strip
  const statParts: { value: number; label: string }[] = [];
  if (stats?.players != null) statParts.push({ value: stats.players, label: "players" });
  if (stats?.downloads != null) statParts.push({ value: stats.downloads, label: "downloads" });
  if (stats?.stars != null) statParts.push({ value: stats.stars, label: "stars" });
  const hasStats = !!stats && !!(stats.players || stats.downloads || stats.stars);

  const media = item.bannerUrl
    ? { backgroundImage: `url(${item.bannerUrl})` }
    : item.background
      ? { background: item.background }
      : undefined;

  const accent = item.accentColor
    ? ({ "--card-accent": item.accentColor } as CSSProperties)
    : undefined;
  const body = (
    <>
      {media ? (
        <CardMedia>
          <CardBanner data-card-banner="" style={media} />
          {isExternal && (
            <ExternalBadge aria-hidden="true">
              <ArrowUpRight size={13} />
            </ExternalBadge>
          )}
        </CardMedia>
      ) : (
        <CompactHead>
          <Monogram aria-hidden="true">{item.name.charAt(0)}</Monogram>
          {isExternal && (
            <CompactExternal aria-hidden="true">
              <ArrowUpRight size={15} />
            </CompactExternal>
          )}
        </CompactHead>
      )}
      <CardBody>
        <CardTop>
          {comingSoon && <SoonTag>soon!</SoonTag>}
          {statusPill && <StatusBadge $tone={statusPill.tone}>{statusPill.label}</StatusBadge>}
          <Tag>{item.type}</Tag>
          {plats.map((p) => (
            <Tag key={p}>{p}</Tag>
          ))}
        </CardTop>
        <CardTitle>
          {item.name}
          {isExternal && <span className="visually-hidden"> (opens in a new tab)</span>}
        </CardTitle>
        <CardDesc>{item.shortDescription}</CardDesc>
        {(hasStats || techs.length > 0) && (
          <CardFooter>
            {hasStats && (
              <Stats>
                {statParts.map(({ value, label }, i) => (
                  <span key={label}>
                    {i > 0 && " · "}
                    <strong>{numberFormat.format(value)}</strong> {label}
                  </span>
                ))}
              </Stats>
            )}
            {techs.length > 0 && <Techs>{techs.slice(0, 4).join(" · ")}</Techs>}
          </CardFooter>
        )}
      </CardBody>
    </>
  );

  return href ? (
    <ProjectCard href={href} target="_blank" rel="noopener noreferrer" style={accent}>
      {body}
    </ProjectCard>
  ) : (
    <StaticCard style={accent}>{body}</StaticCard>
  );
}

// ---------------------------------------------------------------------------
// Filters: the chip recipe (spec §7.7)
// ---------------------------------------------------------------------------

const FilterRow = styled(FadeUp)`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 28px;
`;

/* Even padding wide enough to hold the checked chip's sparkle, so widths never change */
const FilterChip = styled.label<{ $checked: boolean }>`
  position: relative;
  display: inline-flex;
  align-items: center;
  height: 34px;
  padding: 0 20px;
  border-radius: var(--r-pill);
  border: 1px solid ${(p) => (p.$checked ? "var(--rose)" : "var(--hairline-strong)")};
  background: ${(p) =>
    p.$checked ? "color-mix(in srgb, var(--rose-fill) 14%, transparent)" : "transparent"};
  color: ${(p) => (p.$checked ? "var(--ink)" : "var(--ink-muted)")};
  font-family: var(--font-sans);
  font-size: 14px;
  font-weight: 500;
  letter-spacing: -0.005em;
  line-height: 1;
  text-transform: lowercase;
  cursor: pointer;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
  transition:
    color var(--dur-micro) var(--ease-silk),
    border-color var(--dur-micro) var(--ease-silk),
    transform var(--dur-press) var(--ease-silk);

  @media (hover: hover) {
    &:hover {
      color: var(--ink);
      border-color: ${(p) =>
        p.$checked ? "var(--rose)" : "color-mix(in srgb, var(--rose) 60%, transparent)"};
    }
  }

  &:active {
    transform: scale(0.97);
  }

  /* the radio itself is visually hidden, so the ring goes on the chip */
  &:has(input:focus-visible) {
    outline: 2px solid var(--focus);
    outline-offset: 3px;
  }

  @media (prefers-reduced-motion: reduce) {
    &:active {
      transform: none;
    }
  }
`;

/* The checked chip's leading sparkle, hung in its left padding (it pops in on check) */
const ChipSparkle = styled(Sparkle)`
  position: absolute;
  top: calc(50% - 4.5px);
  left: 6px;
`;

// ---------------------------------------------------------------------------
// Cards: the card recipe (spec §7.5)
// ---------------------------------------------------------------------------

const ProjectGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: clamp(16px, 2vw, 24px);

  @media ${ONE_COLUMN} {
    grid-template-columns: minmax(0, 1fr);
  }
`;

/* Projects without artwork: three across, then two, then one */
const CompactGrid = styled.div<{ $follows: boolean }>`
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: clamp(16px, 2vw, 24px);
  margin-top: ${(p) => (p.$follows ? "clamp(16px, 2vw, 24px)" : "0")};

  @media (max-width: 1000px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  @media ${ONE_COLUMN} {
    grid-template-columns: minmax(0, 1fr);
  }
`;

/* A grid cell; the card inside fills it, so cards in a row share a height */
const cell = css`
  display: flex;
  flex-direction: column;
  min-width: 0;
`;

/* Its reveal animates `translate`/`scale`, so the card's hover transform composes */
const CardReveal = styled(FadeUp)`
  ${cell}
`;

const fadeIn = keyframes`
  from { opacity: 0; }
  to { opacity: 1; }
`;

/* Opacity only, once, when first seen: no lift replay after a filter change */
const CardFade = styled.div`
  ${cell}

  html.reveal-ready &:not(.is-in) {
    opacity: 0;
  }

  &.is-in:not(.reveal-done) {
    transition: opacity var(--dur-micro) var(--ease-silk);
  }
`;

const cardStyles = css`
  position: relative;
  display: flex;
  flex: 1;
  flex-direction: column;
  padding: 8px;
  border-radius: var(--r-lg);
  background: var(--surface);
  border: 1px solid var(--surface-border);
  box-shadow: var(--surface-shadow);
  color: var(--ink);
  text-decoration: none;
  transition: transform 420ms var(--ease-silk);

  /* hover highlight: a pre-painted accent border + glow, faded in */
  &::after {
    content: "";
    position: absolute;
    inset: -1px;
    border-radius: inherit;
    border: 1px solid color-mix(in srgb, var(--card-accent, var(--rose)) 55%, transparent);
    box-shadow: 0 18px 40px -24px var(--glow-rose);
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

    &:hover [data-card-banner] {
      transform: scale(1.03);
    }
  }
`;

const ProjectCard = styled(Link)`
  ${cardStyles}
`;

/* A project with nowhere to link to: the same card, without the link's lift */
const StaticCard = styled.div`
  ${cardStyles}

  &&:hover {
    transform: none;
  }

  &&:hover::after {
    opacity: 0;
  }
`;

const CardMedia = styled.div`
  position: relative;
  aspect-ratio: 2 / 1;
  border-radius: var(--r-md);
  overflow: hidden;
  /* keeps the rounded clip on the compositor while the banner scales */
  isolation: isolate;
`;

const CardBanner = styled.div`
  position: absolute;
  inset: 0;
  background-size: cover;
  background-position: center;
  transition: transform 600ms var(--ease-silk);
`;

/* A card with no artwork leads with its initial on a small tile instead */
const CompactHead = styled.div`
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  padding: 12px 12px 0;
`;

const Monogram = styled.span`
  display: grid;
  place-items: center;
  width: 48px;
  height: 48px;
  border-radius: var(--r-md);
  background: color-mix(in srgb, var(--card-accent, var(--lilac)) 16%, transparent);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--card-accent, var(--lilac)) 28%, transparent);
  font-family: var(--font-serif-display);
  font-variation-settings: "SOFT" 100;
  font-size: 24px;
  font-weight: 560;
  line-height: 1;
  color: var(--card-accent, var(--lilac));
`;

const CompactExternal = styled.span`
  display: flex;
  color: var(--ink-faint);
`;

/* Sits on the banner photo, so it is light in both modes */
const ExternalBadge = styled.span`
  position: absolute;
  top: 10px;
  right: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  border-radius: 50%;
  background: rgba(20, 11, 23, 0.62);
  color: var(--paper);
`;

const CardBody = styled.div`
  display: flex;
  flex: 1;
  flex-direction: column;
  padding: 16px 12px 10px;
`;

const CardTop = styled.div`
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 12px;
`;

const pill = `
  display: inline-flex;
  align-items: center;
  height: 22px;
  padding: 0 9px;
  border-radius: var(--r-pill);
  font-family: var(--font-sans);
  font-size: 11px;
  font-weight: 600;
  line-height: 1;
  text-transform: lowercase;
  white-space: nowrap;
`;

/* The handwritten honey tag, like the homepage tiles' and /games' "soon!" (spec §7.6) */
const SoonTag = styled.span`
  display: inline-block;
  margin-right: 2px;
  font-family: var(--font-hand);
  font-variation-settings: var(--hand-axes);
  font-size: 15px;
  font-weight: 450;
  line-height: 1;
  color: var(--honey);
  rotate: -3deg;
`;

const StatusBadge = styled.span<{ $tone: StatusTone }>`
  ${pill}
  gap: 5px;
  color: var(--${(p) => p.$tone});
  background: color-mix(in srgb, var(--${(p) => p.$tone}) 14%, transparent);

  &::before {
    content: "";
    width: 5px;
    height: 5px;
    border-radius: 50%;
    background: currentColor;
  }
`;

const Tag = styled.span`
  ${pill}
  color: var(--ink-muted);
  box-shadow: inset 0 0 0 1px var(--hairline-strong);
`;

/* Card-title recipe (spec §7.5): Fraunces roman, SOFT 50, weight 560 */
const CardTitle = styled.h3`
  margin: 0 0 6px;
  font-family: var(--font-serif-display);
  font-variation-settings: "SOFT" 50;
  font-size: clamp(20px, 0.6vw + 16px, 26px);
  font-weight: 560;
  letter-spacing: -0.012em;
  line-height: 1.15;
  color: var(--ink);
`;

const CardDesc = styled.p`
  margin: 0;
  font-family: var(--font-sans);
  font-size: 15px;
  line-height: 1.55;
  color: var(--ink-muted);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
`;

const CardFooter = styled.div`
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-top: auto;
  padding-top: 16px;
`;

const Stats = styled.p`
  margin: 0;
  padding-top: 12px;
  border-top: 1px solid var(--hairline);
  font-family: var(--font-sans);
  font-size: 13.5px;
  font-weight: 500;
  line-height: 1.45;
  color: var(--ink-faint);
  /* numbers in a sentence (spec §3.3) */
  font-variant-numeric: lining-nums proportional-nums;

  strong {
    font-weight: 600;
    color: var(--ink);
  }
`;

const Techs = styled.p`
  margin: 0;
  font-family: var(--font-sans);
  font-size: 13.5px;
  font-weight: 500;
  line-height: 1.45;
  color: var(--ink-faint);

  /* the first footer line carries the rule */
  &:first-child {
    padding-top: 12px;
    border-top: 1px solid var(--hairline);
  }
`;

const emptyLayout = css`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 72px 0;
  text-align: center;
`;

const EmptyState = styled(FadeUp)`
  ${emptyLayout}
`;

/* Shown by a filter change, right under the chips: a short fade, not a reveal */
const EmptyStateFade = styled.div`
  ${emptyLayout}
  animation: ${fadeIn} var(--dur-micro) var(--ease-silk) both;
`;

const EmptyIcon = styled.span`
  display: inline-flex;
  color: var(--rose-fill);
`;

const EmptyText = styled.p`
  margin: 0;
  font-family: var(--font-serif-display);
  font-style: italic;
  font-variation-settings: var(--fr-text);
  font-size: 20px;
  font-weight: 360;
  color: var(--ink-muted);
`;
