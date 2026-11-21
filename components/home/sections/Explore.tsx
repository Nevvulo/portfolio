"use client";

import styled from "styled-components";
import { SectionHeader } from "@/components/editorial/SectionHeader";
import { LoadingBox } from "@/components/generics/loading-box";
import { type BentoCardProps, BentoGrid } from "@/components/learn";
import { FadeUp } from "@/components/motion/FadeUp";
import { HomeSection, WideColumn } from "./layout";

/**
 * Explore (structure C, spec §8): the latest articles. Its annotation and H2
 * peek above the fold, so they ripple in with the hero during the intro
 * (`data-ripple`) instead of revealing on scroll.
 */
export function Explore({ posts }: { posts: BentoCardProps[] }) {
  return (
    <ExploreSection>
      <WideColumn>
        <SectionHeader
          ripple
          title="explore"
          lede="Articles, tutorials, videos and clips. Mostly web dev, with some games and music."
          link={{ href: "/learn", label: "read everything →" }}
        />
      </WideColumn>

      {posts.length > 0 ? (
        <BentoGrid posts={posts} />
      ) : (
        <FadeUp variant="lift">
          <SkeletonBentoGrid>
            <SkeletonBentoCard $cols={3} $rows={2} />
            <SkeletonBentoCard $cols={2} $rows={2} />
            <SkeletonBentoCard $cols={2} $rows={1} />
            <SkeletonBentoCard $cols={2} $rows={1} />
            <SkeletonBentoCard $cols={1} $rows={1} />
          </SkeletonBentoGrid>
        </FadeUp>
      )}
    </ExploreSection>
  );
}

/* The one exception to --section-gap: the header peeks ~8vh above the fold */
const ExploreSection = styled(HomeSection)`
  padding-top: 24px;
`;

const SkeletonBentoGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  grid-auto-rows: 200px;
  gap: 16px;
  width: min(100% - 2 * var(--gutter), var(--col-wide));
  margin-inline: auto;
  contain: layout style;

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

const SkeletonBentoCard = styled(LoadingBox)<{ $cols: number; $rows: number }>`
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
