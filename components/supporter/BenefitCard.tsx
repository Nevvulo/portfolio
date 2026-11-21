import { Clock, Lock, type LucideIcon } from "lucide-react";
import Link from "next/link";
import styled from "styled-components";
import type { BadgeType } from "../../constants/badges";
import { SupporterBadge } from "../badges/supporter-badge";
import { HandDrawnIcon } from "../decor/HandDrawnIcon";
import { Sparkle } from "../decor/Sparkle";

// Types
export interface BenefitFeature {
  id: string;
  title: string;
  description: string;
  minTier?: "free" | "tier1" | "tier2";
  special?: "twitch" | "discordBooster";
  badgeType?: BadgeType;
  badgeLink?: string;
  link?: string;
  comingSoon?: boolean;
}

export interface BenefitCategory {
  id: string;
  title: string;
  icon: LucideIcon;
  description: string;
  features: BenefitFeature[];
}

// Helper to get tier level
export function getTierLevel(tier: string): number {
  if (tier === "tier2") return 2;
  if (tier === "tier1") return 1;
  return 0;
}

// Feature Status Icon Component
interface FeatureStatusIconProps {
  unlocked: boolean;
  comingSoon?: boolean;
}

export function FeatureStatusIcon({ unlocked, comingSoon }: FeatureStatusIconProps) {
  return (
    <StatusIconWrapper $unlocked={unlocked} aria-hidden="true">
      {unlocked ? (
        <Sparkle size={10} tone="honey" />
      ) : comingSoon ? (
        <Clock size={14} />
      ) : (
        <Lock size={14} />
      )}
    </StatusIconWrapper>
  );
}

// Feature Item Component
interface BenefitFeatureItemProps {
  feature: BenefitFeature;
  unlocked: boolean;
}

export function BenefitFeatureItem({ feature, unlocked }: BenefitFeatureItemProps) {
  return (
    <FeatureItemWrapper>
      <FeatureStatusIcon unlocked={unlocked} comingSoon={feature.comingSoon} />
      <FeatureContent>
        <FeatureTitle $unlocked={unlocked}>
          <span className="visually-hidden">{unlocked ? "Unlocked: " : "Locked: "}</span>
          {feature.title}
          {feature.comingSoon && <ComingSoonTag>soon!</ComingSoonTag>}
        </FeatureTitle>
        <FeatureDescription>{feature.description}</FeatureDescription>
      </FeatureContent>
      {feature.badgeType && (
        <BadgePreview
          href={feature.badgeLink || "#"}
          target={feature.badgeLink?.startsWith("http") ? "_blank" : undefined}
          rel={feature.badgeLink?.startsWith("http") ? "noopener noreferrer" : undefined}
        >
          <SupporterBadge type={feature.badgeType} size="small" />
        </BadgePreview>
      )}
      {feature.link && unlocked && (
        <FeatureLink href={feature.link} aria-label={`Open ${feature.title}`}>
          <span aria-hidden="true">{feature.link.startsWith("http") ? "↗" : "→"}</span>
        </FeatureLink>
      )}
    </FeatureItemWrapper>
  );
}

// Category Card Component
interface BenefitCategoryCardProps {
  category: BenefitCategory;
  isFeatureUnlocked: (feature: BenefitFeature) => boolean;
}

export function BenefitCategoryCard({ category, isFeatureUnlocked }: BenefitCategoryCardProps) {
  const IconComponent = category.icon;

  return (
    <CategoryCardWrapper>
      <CategoryHeader>
        <HandDrawnIcon icon={IconComponent} size={34} />
        <CategoryInfo>
          <CategoryTitle>{category.title}</CategoryTitle>
          <CategoryDescription>{category.description}</CategoryDescription>
        </CategoryInfo>
      </CategoryHeader>

      <FeaturesList>
        {category.features.map((feature) => {
          const unlocked = isFeatureUnlocked(feature);
          return <BenefitFeatureItem key={feature.id} feature={feature} unlocked={unlocked} />;
        })}
      </FeaturesList>
    </CategoryCardWrapper>
  );
}

// Styled Components
// Typographic rows divided by hairlines (spec §7.5: no cards for lists)
const StatusIconWrapper = styled.span<{ $unlocked: boolean }>`
  display: flex;
  flex: none;
  justify-content: center;
  width: 16px;
  /* centres the glyph on the first 15px line */
  padding-top: ${(props) => (props.$unlocked ? "6px" : "4px")};
  color: var(--ink-faint);
`;

const FeatureItemWrapper = styled.li`
  display: flex;
  align-items: flex-start;
  gap: 14px;
  padding: 16px 0;
  border-top: 1px solid var(--hairline);

  &:last-child {
    border-bottom: 1px solid var(--hairline);
  }
`;

const FeatureContent = styled.div`
  flex: 1;
  min-width: 0;
`;

const FeatureTitle = styled.div<{ $unlocked: boolean }>`
  font-family: var(--font-sans);
  font-size: 15px;
  font-weight: 600;
  line-height: 1.45;
  letter-spacing: -0.003em;
  color: ${(props) => (props.$unlocked ? "var(--ink)" : "var(--ink-muted)")};
`;

/* "soon!" tag (spec §7.6): Shantell, --honey, tilted */
const ComingSoonTag = styled.span`
  display: inline-block;
  margin-left: 8px;
  font-family: var(--font-hand);
  font-variation-settings: var(--hand-axes);
  font-weight: 500;
  font-size: 13.5px;
  line-height: 1;
  color: var(--honey);
  rotate: 6deg;
`;

const FeatureDescription = styled.div`
  margin-top: 3px;
  font-family: var(--font-sans);
  font-size: 14px;
  line-height: 1.5;
  color: var(--ink-faint);
`;

const BadgePreview = styled(Link)`
  display: flex;
  flex: none;
  align-items: center;
  text-decoration: none;
  transition: transform var(--dur-hover) var(--ease-silk);

  @media (hover: hover) {
    &:hover {
      transform: scale(1.05);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    &:hover {
      transform: none;
    }
  }
`;

const FeatureLink = styled(Link)`
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border: 1px solid var(--hairline-strong);
  border-radius: var(--r-pill);
  font-family: var(--font-sans);
  font-size: 15px;
  color: var(--ink-muted);
  text-decoration: none;
  transition:
    color var(--dur-micro) var(--ease-silk),
    border-color var(--dur-micro) var(--ease-silk);

  span {
    display: inline-block;
    transition: transform var(--dur-hover) var(--ease-silk);
  }

  @media (hover: hover) {
    &:hover {
      color: var(--rose);
      border-color: color-mix(in srgb, var(--rose) 60%, transparent);
    }

    &:hover span {
      transform: translateX(2px);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    &:hover span {
      transform: none;
    }
  }
`;

const FeaturesList = styled.ul`
  margin: 0;
  padding: 0;
  list-style: none;
`;

const CategoryCardWrapper = styled.section`
  min-width: 0;
`;

const CategoryHeader = styled.div`
  display: flex;
  align-items: center;
  gap: 14px;
  margin-bottom: 18px;
`;

const CategoryInfo = styled.div`
  flex: 1;
`;

/* H3 recipe (spec §3.3) */
const CategoryTitle = styled.h2`
  margin: 0;
  font-family: var(--font-serif-display);
  font-style: italic;
  font-variation-settings: var(--fr-sub);
  font-size: clamp(24px, 1vw + 18px, 30px);
  font-weight: 480;
  letter-spacing: -0.012em;
  line-height: 1.15;
  text-transform: lowercase;
  color: var(--ink);
`;

const CategoryDescription = styled.p`
  margin: 4px 0 0;
  font-family: var(--font-sans);
  font-size: 15px;
  line-height: 1.45;
  color: var(--ink-faint);
`;
