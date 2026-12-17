"use client";

import styled from "styled-components";
import { FadeUp, FadeUpGroup } from "../motion/FadeUp";
import { Magnetize } from "../effects/Magnetize";
import { Skeleton } from "../generics/skeleton";
import { BentoCard, type BentoCardProps } from "./BentoCard";

interface BentoGridProps {
  posts: BentoCardProps[];
  compact?: boolean;
  /**
   * Reveal the cards with a diagonal lift as the grid scrolls in (spec §5.2,
   * §8), or the empty state with a soft rise. On by default; pass false when
   * an ancestor already reveals the grid.
   */
  reveal?: boolean;
  /** ms before the first card (or the empty state) reveals, e.g. to follow a page entrance */
  baseDelay?: number;
  /** Reveal on mount (after two frames) instead of when the grid scrolls in */
  immediate?: boolean;
}

export function BentoGrid({
  posts,
  compact,
  reveal = true,
  baseDelay = 0,
  immediate = false,
}: BentoGridProps) {
  if (posts.length === 0) {
    const empty = (
      <>
        <EmptyTitle>nothing here yet</EmptyTitle>
        <EmptyDescription>New articles land here first. Check back soon.</EmptyDescription>
      </>
    );
    if (!reveal) return <EmptyState>{empty}</EmptyState>;
    return (
      <RevealEmptyState size="sm" delay={baseDelay} immediate={immediate}>
        {empty}
      </RevealEmptyState>
    );
  }

  if (compact) {
    return (
      <CompactGridContainer>
        {posts.map((post) => (
          <BentoCard key={post.id} {...post} />
        ))}
      </CompactGridContainer>
    );
  }

  const cards = posts.map((post) => (
    <Magnetize key={post.id} shimmer>
      <BentoCard {...post} />
    </Magnetize>
  ));

  if (!reveal) return <GridContainer>{cards}</GridContainer>;

  return (
    <RevealGridContainer
      pattern="diagonal"
      columns="auto"
      variant="lift"
      baseDelay={baseDelay}
      immediate={immediate}
    >
      {cards}
    </RevealGridContainer>
  );
}

// COMPACT GRID for news - smaller rows, simpler layout, right-aligned
const CompactGridContainer = styled.div`
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 10px;
  padding: 0 48px;
  max-width: 1400px;
  margin: 0 auto;
  box-sizing: border-box;
`;

/**
 * The bento grid: 6 columns, and every card spans an even number of them
 * (see the wrappers in BentoCard), so rows always close with no stranded
 * column; `dense` flow lets a later card backfill any gap a big one leaves.
 * Sits in the page's wide column (spec §7.0), so it lines up with the nav and
 * section headers. No overflow clipping: cards lift and cast their static
 * shadow past the cell.
 */
const gridStyles = `
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  grid-auto-rows: 200px;
  grid-auto-flow: dense;
  gap: 16px;
  width: min(100% - 2 * var(--gutter), var(--col-wide));
  margin: 0 auto;
  padding: 0;
  box-sizing: border-box;
  contain: layout style;

  /* Ensure grid items stretch to fill their cells. Magnetize wrappers are
     display: contents, so their children are the real grid items */
  & > *,
  & > .mag-wrap > * {
    min-height: 100%;
    height: 100%;
    min-width: 0;
  }

  @media (max-width: 1200px) {
    grid-template-columns: repeat(4, 1fr);
    grid-auto-rows: 180px;
  }

  @media (max-width: 900px) {
    grid-template-columns: repeat(2, 1fr);
    grid-auto-rows: 180px;
    gap: 14px;
  }

  @media (max-width: 600px) {
    grid-template-columns: 1fr;
    grid-auto-rows: auto;
    gap: 16px;
  }
`;

const GridContainer = styled.div`
  ${gridStyles}
`;

const RevealGridContainer = styled(FadeUpGroup)`
  ${gridStyles}
`;

const emptyStateStyles = `
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 48px;
  text-align: center;
  max-width: 1400px;
  margin: 0 auto;
  box-sizing: border-box;
`;

const EmptyState = styled.div`
  ${emptyStateStyles}
`;

const RevealEmptyState = styled(FadeUp)`
  ${emptyStateStyles}
`;

const EmptyTitle = styled.h2`
  margin: 0 0 8px;
  font-family: var(--font-serif-display);
  font-style: italic;
  font-variation-settings: var(--fr-sub);
  font-size: 28px;
  font-weight: 420;
  letter-spacing: -0.012em;
  color: var(--ink);
`;

const EmptyDescription = styled.p`
  margin: 0;
  font-family: var(--font-sans);
  font-size: 16px;
  color: var(--ink-muted);
`;

// ========== SKELETON LOADING ==========
const SkeletonBentoGrid = styled.div`
  ${gridStyles}
`;

const SkeletonBentoCard = styled(Skeleton)<{ $cols: number; $rows: number }>`
  border-radius: var(--r-lg);
  grid-column: span ${(p) => p.$cols};
  grid-row: span ${(p) => p.$rows};

  @media (max-width: 900px) {
    grid-column: span ${(p) => Math.min(p.$cols, 2)};
  }

  @media (max-width: 600px) {
    grid-column: span 1 !important;
    grid-row: span 1 !important;
    min-height: 200px;
  }
`;

export function BentoGridSkeleton() {
  return (
    <SkeletonBentoGrid>
      <SkeletonBentoCard $cols={3} $rows={2} />
      <SkeletonBentoCard $cols={2} $rows={2} />
      <SkeletonBentoCard $cols={2} $rows={1} />
      <SkeletonBentoCard $cols={2} $rows={1} />
      <SkeletonBentoCard $cols={1} $rows={1} />
    </SkeletonBentoGrid>
  );
}

export default BentoGrid;
