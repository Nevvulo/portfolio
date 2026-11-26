import { PageFooter } from "@/components/editorial/Colophon";
import { useUser } from "@/src/lib/auth";
import { faDiscord } from "@fortawesome/free-brands-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { BadgeCheck, Bot, Clock, Crown, Gamepad2, Lock, MessageSquare, Vault } from "lucide-react";
import Head from "next/head";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import styled from "styled-components";
import { SupporterBadge } from "@/components/badges/supporter-badge";
import { HandDrawnIcon } from "@/components/decor/HandDrawnIcon";
import { Sparkle } from "@/components/decor/Sparkle";
import { PageHeader } from "@/components/editorial/PageHeader";
import { SectionHeader } from "@/components/editorial/SectionHeader";
import { FadeUp } from "@/components/motion/FadeUp";
import { SimpleNavbar } from "@/components/navbar/simple";
import {
  DiscordCommandShowcase,
  NEVI_INVITE_URL,
} from "@/components/supporter/DiscordCommandShowcase";
import { Button } from "@/components/ui/Button";
import { TextLink } from "@/components/ui/TextLink";
import { BadgeType } from "@/constants/badges";
import { STAGGER } from "@/constants/motion";
import { useSupporterStatus } from "@/hooks/useSupporterStatus";
import { useVeil, type VeilSettings } from "@/lib/veil-store";

/** The support pages' warm veil (spec §10.2), a touch calmer for a long list */
const SUPPORTER_VEIL: Partial<VeilSettings> = {
  intensity: 0.8,
  dimTo: 0.72,
  motion: "live",
  warm: 0.6,
  heroBoost: false,
};

/** The first content block follows the PageHeader entrance (spec §5.4) */
const FIRST_BLOCK_DELAY_MS = 420;

/**
 * True while the page entrance plays (spec §5.4). A block that reveals by then
 * was on screen at load, so it waits its turn behind the PageHeader.
 */
function useEntering(): boolean {
  const [entering, setEntering] = useState(true);
  useEffect(() => {
    const timer = window.setTimeout(() => setEntering(false), FIRST_BLOCK_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, []);
  return entering;
}

// Feature categories and their features
const BENEFIT_CATEGORIES = [
  {
    id: "software",
    title: "Software Perks",
    icon: Bot,
    description: "Exclusive access to software and bot features",
    features: [
      {
        id: "nevi-bot",
        title: "@Nevi Discord bot",
        description:
          "Unlock 10x-20x daily limits on premium commands, exclusive badges, and credits recognition. See full command list below.",
        minTier: "tier1" as const,
        tags: ["10x limits", "Badges", "/credits recognition"],
      },
      {
        id: "golfquest",
        title: "Golfquest cosmetics & features",
        description:
          "Exclusive cosmetics, special game modes, and supporter-only features in Golfquest.",
        minTier: "tier1" as const,
        comingSoon: true,
        customIcon: Gamepad2,
      },
      {
        id: "courses",
        title: "Continuous courses",
        description:
          "Under heavy development, special access to engineering courses & an all new modern course builder/CMS",
        minTier: "tier2" as const,
        comingSoon: true,
        customIcon: Gamepad2,
      },
    ],
  },
  {
    id: "content",
    title: "Content Access",
    icon: Vault,
    description: "Exclusive resources and early access content",
    features: [
      {
        id: "vault",
        title: "Legend Vault",
        description:
          "Access exclusive resources, downloadables, and supporter-only content curated just for you.",
        minTier: "tier1" as const,
        link: "/vault",
        isVaultCTA: true,
      },
      {
        id: "early-access",
        title: "Limited & early access content",
        description:
          "Be the first to see new music, writing, videos, and projects before they're publicly released. Includes supporter-only content",
        minTier: "tier1" as const,
        link: "/learn",
      },
      {
        id: "tier2-content",
        title: "Monthly digital loot",
        description:
          "Exclusive digital content delivered monthly - wallpapers, assets, limited items, and surprise goodies.",
        minTier: "tier2" as const,
      },
    ],
  },
  {
    id: "lounge",
    title: "Lounge Access",
    icon: MessageSquare,
    description: "Exclusive chat rooms and community spaces",
    features: [
      {
        id: "vip-channels",
        title: "VIP chat channels",
        description: "Access to exclusive tier-gated channels in the lounge",
        minTier: "tier1" as const,
        link: "https://lounge.nev.so",
      },
      {
        id: "tier2-lounge",
        title: "Super VIP lounge",
        description: "Ultra-exclusive channel for Super Legend II members",
        minTier: "tier2" as const,
        link: "https://lounge.nev.so",
      },
      {
        id: "jungle",
        title: "The Jungle",
        description: "Shared listening room to enjoy music together",
        minTier: "free" as const,
        link: "https://lounge.nev.so/jungle",
      },
    ],
  },
  {
    id: "cosmetics",
    title: "Badges & Cosmetics",
    icon: BadgeCheck,
    description: "Stand out with exclusive badges and profile customization",
    features: [
      {
        id: "super-legend-badge",
        title: "Super Legend badge",
        description: "Exclusive badge displayed on your profile - evolves with your tier",
        minTier: "tier1" as const,
        isDynamicBadge: true,
        badgeLink: "/support",
      },
      {
        id: "twitch-badge",
        title: "Twitch sub badge",
        description: "Purple badge showing your Twitch subscription tier",
        special: "twitch" as const,
        badgeType: BadgeType.TWITCH_SUB_T1,
        badgeLink: "https://www.twitch.tv/subs/nevvulo",
      },
      {
        id: "discord-boost-badge",
        title: "Discord booster badge",
        description: "Pink badge for Discord server boosters",
        special: "discordBooster" as const,
        badgeType: BadgeType.DISCORD_BOOSTER,
        badgeLink: "https://discord.com/channels/363516708062756886/boosts",
      },
      {
        id: "credits-page",
        title: "Credits page recognition",
        description: "Get featured on the /credits page (opt-in)",
        minTier: "tier1" as const,
        link: "/credits",
      },
    ],
  },
];

function getTierLevel(tier: string): number {
  if (tier === "tier2") return 2;
  if (tier === "tier1") return 1;
  return 0;
}

export default function SupporterBenefits() {
  useVeil(SUPPORTER_VEIL);
  const entering = useEntering();
  const { isSignedIn } = useUser();
  const { status, isLoading } = useSupporterStatus();

  // Compute user's effective tier
  const userTier = useMemo(() => {
    if (!status) return "free";
    // Super Legend II
    if (status.clerkPlan === "super_legend_2" && status.clerkPlanStatus === "active") {
      return "tier2";
    }
    // Super Legend I
    if (status.clerkPlan === "super_legend" && status.clerkPlanStatus === "active") {
      return "tier1";
    }
    // Twitch T3 gets tier2
    if (status.twitchSubTier === 3) return "tier2";
    // Twitch T1/T2 gets tier1
    if (status.twitchSubTier && status.twitchSubTier >= 1) return "tier1";
    // Discord booster gets tier1
    if (status.discordBooster) return "tier1";
    return "free";
  }, [status]);

  const userTierLevel = getTierLevel(userTier);
  const isFounder =
    !isLoading && status?.founderNumber !== undefined && status?.founderNumber !== null;
  const showFounder = Boolean(isSignedIn && isFounder);
  // The categories follow the founder note when there is one
  const categoriesDelay = FIRST_BLOCK_DELAY_MS + (showFounder ? STAGGER.block : 0);

  const isFeatureUnlocked = (feature: (typeof BENEFIT_CATEGORIES)[0]["features"][0]) => {
    if ("special" in feature && feature.special === "twitch") {
      return status?.twitchSubTier != null;
    }
    if ("special" in feature && feature.special === "discordBooster") {
      return status?.discordBooster === true;
    }
    if (!("minTier" in feature) || !feature.minTier) return true;
    return userTierLevel >= getTierLevel(feature.minTier);
  };

  const lede = isSignedIn ? (
    userTier === "free" ? (
      <>
        You&apos;re on the free tier.{" "}
        <TextLink href="/support">Upgrade to unlock more.</TextLink>
      </>
    ) : (
      <>
        You&apos;re a <TierName>{userTier === "tier2" ? "Super Legend II" : "Super Legend I"}</TierName>.
      </>
    )
  ) : (
    <>
      <TextLink href="/auth/sign-in?returnTo=/supporter">Sign in</TextLink> to see your benefits.
    </>
  );

  return (
    <SupporterView>
      <SimpleNavbar backRoute="/" />

      <PageHeader title="perks" lede={lede} />

      <Main>
        {/* Founder Badge Status - only shown to founders */}
        {showFounder && (
          <FounderStatus size="sm" immediate delay={FIRST_BLOCK_DELAY_MS}>
            <FounderStatusIcon aria-hidden="true">
              <Crown size={20} strokeWidth={1.75} />
            </FounderStatusIcon>
            <div>
              <FounderStatusTitle>Founder #{status?.founderNumber}</FounderStatusTitle>
              <FounderStatusDescription>
                You&apos;ve got a special permanent badge &amp; Discord role. Thanks for being an
                early supporter.
              </FounderStatusDescription>
            </div>
          </FounderStatus>
        )}

        <CategoriesGrid>
          {BENEFIT_CATEGORIES.map((category, index) => {
            const headingId = `perks-${category.id}`;
            // The first plays with the page entrance. The rest play as they scroll
            // in, queueing behind it in page order if they were on screen at load.
            const first = index === 0;
            return (
              <Category
                key={category.id}
                forwardedAs="section"
                variant="lift"
                immediate={first}
                delay={first || entering ? categoriesDelay + index * STAGGER.block : 0}
                aria-labelledby={headingId}
              >
                <CategoryHeader>
                  <HandDrawnIcon icon={category.icon} size={34} />
                  <div>
                    <CategoryTitle id={headingId}>{category.title}</CategoryTitle>
                    <CategoryDescription>{category.description}</CategoryDescription>
                  </div>
                </CategoryHeader>

                <FeaturesList>
                  {category.features.map((feature) => {
                    const unlocked = !!(isSignedIn && !isLoading && isFeatureUnlocked(feature));
                    const hasComingSoon = "comingSoon" in feature && feature.comingSoon;
                    const featureLink = "link" in feature ? feature.link : undefined;
                    const isVaultCTA = "isVaultCTA" in feature && feature.isVaultCTA;
                    const badgeLink = "badgeLink" in feature ? feature.badgeLink : undefined;
                    const badgeLinkIsExternal =
                      typeof badgeLink === "string" && badgeLink.startsWith("http");
                    const featureLinkIsExternal =
                      typeof featureLink === "string" && featureLink.startsWith("http");
                    return (
                      <FeatureItem key={feature.id}>
                        <FeatureStatus $unlocked={unlocked} aria-hidden="true">
                          {unlocked ? (
                            <Sparkle size={10} tone="honey" />
                          ) : hasComingSoon ? (
                            <Clock size={14} />
                          ) : (
                            <Lock size={14} />
                          )}
                        </FeatureStatus>
                        <FeatureContent>
                          <FeatureTitle $unlocked={unlocked}>
                            <span className="visually-hidden">
                              {unlocked ? "Unlocked: " : "Locked: "}
                            </span>
                            {feature.title}
                            {hasComingSoon && <SoonTag>soon!</SoonTag>}
                          </FeatureTitle>
                          <FeatureDescription>{feature.description}</FeatureDescription>
                          {"tags" in feature && feature.tags && (
                            <FeatureTags>
                              {feature.tags.map((tag) => (
                                <FeatureTag key={tag}>{tag}</FeatureTag>
                              ))}
                            </FeatureTags>
                          )}
                          {isVaultCTA && unlocked && featureLink && (
                            <VaultCTA>
                              <Button
                                variant="ghost"
                                size="sm"
                                href={featureLink}
                                icon={<Vault />}
                              >
                                Open the Vault
                              </Button>
                            </VaultCTA>
                          )}
                        </FeatureContent>
                        {"isDynamicBadge" in feature && feature.isDynamicBadge && badgeLink ? (
                          unlocked ? (
                            <BadgePreview
                              href={badgeLink}
                              target={badgeLinkIsExternal ? "_blank" : undefined}
                              rel={badgeLinkIsExternal ? "noopener noreferrer" : undefined}
                            >
                              <SupporterBadge
                                type={
                                  userTier === "tier2"
                                    ? BadgeType.SUPER_LEGEND_2
                                    : BadgeType.SUPER_LEGEND
                                }
                                size="small"
                              />
                            </BadgePreview>
                          ) : (
                            <LockedBadgeIcon aria-hidden="true">
                              <Lock size={16} />
                            </LockedBadgeIcon>
                          )
                        ) : (
                          "badgeType" in feature &&
                          feature.badgeType &&
                          badgeLink && (
                            <BadgePreview
                              href={badgeLink}
                              target={badgeLinkIsExternal ? "_blank" : undefined}
                              rel={badgeLinkIsExternal ? "noopener noreferrer" : undefined}
                            >
                              <SupporterBadge type={feature.badgeType} size="small" />
                            </BadgePreview>
                          )
                        )}
                        {featureLink && unlocked && !isVaultCTA && (
                          <FeatureLink href={featureLink} aria-label={`Open ${feature.title}`}>
                            <span aria-hidden="true">{featureLinkIsExternal ? "↗" : "→"}</span>
                          </FeatureLink>
                        )}
                      </FeatureItem>
                    );
                  })}
                </FeaturesList>
              </Category>
            );
          })}
        </CategoriesGrid>

        {/* Discord Bot Commands Showcase */}
        <BotShowcaseSection>
          <SectionHeader title="@Nevi Bot Commands" />
          <FadeUp variant="lift">
            <DiscordCommandShowcase />
          </FadeUp>
          <InviteAction size="sm">
            <Button
              variant="ghost"
              href={NEVI_INVITE_URL}
              rel="noopener noreferrer"
              icon={<FontAwesomeIcon icon={faDiscord} />}
            >
              add @nevi to your server
            </Button>
          </InviteAction>
        </BotShowcaseSection>

        <CTASection>
          {userTier !== "tier2" && (
            <>
              <SectionHeader
                title="Want more benefits?"
                squiggle="more"
                lede="Upgrade your membership to unlock all features and support Nevulo."
                align="center"
              />
              <FadeUp size="sm" delay={160}>
                <Button href="/support">View Plans</Button>
              </FadeUp>
            </>
          )}
          {userTier === "tier2" && (
            <SectionHeader
              title="Thank you"
              squiggle="you"
              lede="You have access to all benefits. Your support means everything."
              align="center"
            />
          )}
        </CTASection>
      </Main>

      <PageFooter />

      <Head>
        <title>Supporter | Nevulo</title>
        <meta
          name="description"
          content="Discover all the benefits of being a Super Legend supporter. Exclusive content, VIP access, badges, and more!"
        />
        <meta property="og:title" content="Supporter | Nevulo" />
        <meta
          property="og:description"
          content="Discover all the benefits of being a Super Legend supporter."
        />
        <meta property="og:url" content="https://nev.so/supporter" />
        <meta property="og:site_name" content="Nevulo" />
        <meta
          property="og:image"
          content="https://nev.so/api/og?title=Supporter%20Benefits&subtitle=Exclusive%20content%2C%20VIP%20access%2C%20badges%2C%20and%20more"
        />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Supporter | Nevulo" />
        <meta name="twitter:description" content="Discover all the benefits of being a Super Legend supporter." />
        <meta
          name="twitter:image"
          content="https://nev.so/api/og?title=Supporter%20Benefits&subtitle=Exclusive%20content%2C%20VIP%20access%2C%20badges%2C%20and%20more"
        />
      </Head>
    </SupporterView>
  );
}

/* No opaque background: the global lava veil shows through */
const SupporterView = styled.div`
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  width: 100%;
`;

const Main = styled.main`
  width: min(100% - 2 * var(--gutter), var(--col-wide));
  margin: 0 auto;
  /* the page footer brings its own gap */
`;

const TierName = styled.span`
  font-weight: 480;
  color: var(--honey);
`;

// ---- Categories: typographic sections divided by hairlines, not boxes

const CategoriesGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: clamp(56px, 6vw, 80px) clamp(40px, 5vw, 72px);

  @media (max-width: 900px) {
    grid-template-columns: minmax(0, 1fr);
  }
`;

const Category = styled(FadeUp)`
  min-width: 0;
`;

const CategoryHeader = styled.div`
  display: flex;
  align-items: center;
  gap: 14px;
  margin-bottom: 18px;
`;

/* H3 recipe on the category heading (spec §3.3) */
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

const FeaturesList = styled.ul`
  margin: 0;
  padding: 0;
  list-style: none;
`;

const FeatureItem = styled.li`
  display: flex;
  align-items: flex-start;
  gap: 14px;
  padding: 16px 0;
  border-top: 1px solid var(--hairline);

  &:last-child {
    border-bottom: 1px solid var(--hairline);
  }
`;

const FeatureStatus = styled.span<{ $unlocked: boolean }>`
  display: flex;
  flex: none;
  justify-content: center;
  width: 16px;
  /* centres the glyph on the first 15px line */
  padding-top: ${(p) => (p.$unlocked ? "6px" : "4px")};
  color: var(--ink-faint);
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
  color: ${(p) => (p.$unlocked ? "var(--ink)" : "var(--ink-muted)")};
`;

/* "soon!" tag (spec §7.6): Shantell, --honey, tilted */
const SoonTag = styled.span`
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

const FeatureTags = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 10px;
`;

/* pastel pill (spec §7.5 pill recipe) */
const FeatureTag = styled.span`
  padding: 4px 10px;
  border-radius: var(--r-pill);
  background: color-mix(in srgb, var(--lilac) 14%, transparent);
  font-family: var(--font-sans);
  font-size: 11px;
  font-weight: 600;
  line-height: 1.2;
  text-transform: lowercase;
  color: var(--lilac);
`;

const VaultCTA = styled.div`
  margin-top: 14px;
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

const LockedBadgeIcon = styled.span`
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border: 1px dashed var(--hairline-strong);
  border-radius: var(--r-sm);
  color: var(--ink-faint);
`;

// ---- Founder status (signed-in founders only): a typographic block between
// hairlines, not a card (spec §7.5)

const FounderStatus = styled(FadeUp)`
  display: flex;
  align-items: center;
  gap: 16px;
  max-width: 640px;
  margin-bottom: clamp(40px, 5vw, 56px);
  padding: 22px 0;
  border-top: 1px solid var(--hairline);
  border-bottom: 1px solid var(--hairline);
`;

const FounderStatusIcon = styled.span`
  display: flex;
  flex: none;
  color: var(--honey);
`;

/* H3 recipe (spec §3.3), in the supporter accent */
const FounderStatusTitle = styled.p`
  margin: 0 0 4px;
  font-family: var(--font-serif-display);
  font-style: italic;
  font-variation-settings: var(--fr-sub);
  font-size: clamp(24px, 1vw + 18px, 30px);
  font-weight: 480;
  letter-spacing: -0.012em;
  line-height: 1.15;
  text-transform: lowercase;
  font-variant-numeric: lining-nums;
  color: var(--honey);
`;

const FounderStatusDescription = styled.p`
  margin: 0;
  font-family: var(--font-sans);
  font-size: 15px;
  line-height: 1.5;
  color: var(--ink-muted);
`;

// ---- Bot showcase + closing call to action

const BotShowcaseSection = styled.section`
  margin-top: var(--section-gap);
`;

const InviteAction = styled(FadeUp)`
  margin-top: 24px;
`;

const CTASection = styled.section`
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-top: var(--section-gap);
  text-align: center;
`;
