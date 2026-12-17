import { useQuery as useRQ } from "@tanstack/react-query";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import type { ReactNode } from "react";
import styled from "styled-components";
import { Annotation } from "@/components/decor/Annotation";
import { SectionHeader } from "@/components/editorial/SectionHeader";
import { FadeUp } from "@/components/motion/FadeUp";
import { Button } from "@/components/ui/Button";
import { glassRim } from "@/components/ui/glass-rim";
import { VIDEO_PRIORITY } from "@/constants/features";
import { useVeil } from "@/lib/veil-store";
import { getMyWidgetInteractions } from "@/src/db/actions/dashboard";
import { getMe } from "@/src/db/client/me";
import type { getPostsForBento } from "@/src/db/queries/blog";
import type { featuredContent as featuredContentTable } from "@/src/db/schema";
import type { Software } from "@/src/db/types";
import { useUser } from "@/src/lib/auth";
import { useBentoLayout } from "../../hooks/useBentoLayout";
import { useRecommendations } from "../../hooks/useRecommendations";
import type { DiscordWidgetSummary } from "../../types/discord";
import { SiteNav } from "../navbar/SiteNav";
import { HomeFeed, HomeFeedSkeleton } from "./HomeFeed";
import { LevelProgress } from "./LevelProgress";
import { QuickAccessBar } from "./QuickAccessBar";
import { StarField } from "./StarField";
import { HomeColophon } from "./sections/Colophon";
import {
  ActivityWidget,
  BENTO_SIZES,
  BentoCell,
  BentoWidgetGrid,
  CommunityWidget,
  FeaturedCarousel,
  GamesWidget,
  IntegrationsWidget,
  LatestContentWidget,
  MusicWidget,
  PerksWidget,
  SoftwareWidget,
  VideosWidget,
  WidgetTracker,
} from "./widgets";

interface AuthenticatedHomeProps {
  discordWidget?: DiscordWidgetSummary | null;
  allWidgetPosts?: Awaited<ReturnType<typeof getPostsForBento>>;
  featuredContent?: (typeof featuredContentTable.$inferSelect)[];
  featuredGames?: Software[];
}

/** The signed-out homepage's lava, minus the hero boost (there's no hero here) */
const SIGNED_IN_VEIL = {
  intensity: 1,
  dimTo: 0.72,
  motion: "live",
  warm: "scroll",
  heroBoost: false,
  cursor: true,
} as const;

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "good morning";
  if (hour < 18) return "good afternoon";
  return "good evening";
}

export function AuthenticatedHome({
  discordWidget,
  allWidgetPosts,
  featuredContent,
  featuredGames,
}: AuthenticatedHomeProps) {
  useVeil(SIGNED_IN_VEIL);
  const { user: clerkUser } = useUser();
  const searchParams = useSearchParams();
  const mockLevelParam = searchParams?.get("mockLevel");
  const mockLevel = mockLevelParam ? Number(mockLevelParam) : undefined;

  const { data: dbUser } = useRQ({
    queryKey: ["me"],
    queryFn: () => getMe(),
    staleTime: 30_000,
  });

  const displayName =
    dbUser?.displayName || clerkUser?.displayName || clerkUser?.firstName || "there";
  // The signed-in provider picture, the same one the nav shows
  const avatarUrl = clerkUser?.imageUrl || dbUser?.avatarUrl;

  // Widget interaction ordering
  const { data: interactions } = useRQ({
    queryKey: ["myWidgetInteractions"],
    queryFn: () => getMyWidgetInteractions(),
    staleTime: 60_000,
  });
  const laidOutWidgets = useBentoLayout(interactions);
  // while videos are deprioritised, their widget always sits last
  const sortedWidgets =
    VIDEO_PRIORITY === "low"
      ? [
          ...laidOutWidgets.filter((w) => w.id !== "videos"),
          ...laidOutWidgets.filter((w) => w.id === "videos"),
        ]
      : laidOutWidgets;

  const WIDGET_RENDERERS: Record<string, (size: string) => ReactNode> = {
    "latest-content": (size) => (
      <LatestContentWidget
        compact={size === "small" || size === "medium"}
        posts={allWidgetPosts ?? undefined}
      />
    ),
    music: () => <MusicWidget />,
    activity: () => <ActivityWidget />,
    community: () => <CommunityWidget discordWidget={discordWidget} />,
    integrations: () => <IntegrationsWidget />,
    perks: () => <PerksWidget />,
    videos: () => <VideosWidget posts={allWidgetPosts ?? undefined} />,
    software: () => <SoftwareWidget />,
    games: () => <GamesWidget games={featuredGames} />,
  };

  // Recommendations + infinite scroll (shared hook)
  const {
    posts: articlePosts,
    isLoading,
    loadMoreRef,
    isLoadingMore,
  } = useRecommendations({
    excludeNews: true,
    excludeShorts: true,
    postsPerPage: 12,
  });

  const hasPosts = articlePosts.length > 0;

  const firstName = displayName.split(" ")[0];

  return (
    <>
      {/* The same nav as the signed-out homepage, with the skull docked */}
      <SiteNav variant="home" heroMarkVisible={false} />

      <Page>
        <StarField />
        <Column>
          {/* Greeting: a handwritten note over the italic serif name, as on the hero */}
          <Welcome forwardedAs="header" immediate>
            {avatarUrl && (
              <Avatar>
                <Image src={avatarUrl} alt="" width={72} height={72} />
              </Avatar>
            )}
            <WelcomeText>
              <Annotation immediate delay={160}>
                {getGreeting()}
              </Annotation>
              <WelcomeName>{firstName}</WelcomeName>
            </WelcomeText>
          </Welcome>
          <LevelRow immediate delay={120}>
            <LevelProgress compact showBadges mockLevel={mockLevel} />
          </LevelRow>

          <QuickAccessSection forwardedAs="section" immediate delay={200}>
            <QuickAccessBar />
          </QuickAccessSection>

          <WidgetSection forwardedAs="section" immediate delay={280}>
            <FeaturedCarousel items={featuredContent} />
          </WidgetSection>

          {/* Bento widget grid — sorted by interaction count */}
          <FadeUp delay={80}>
            <BentoWidgetGrid loading={!interactions}>
              {sortedWidgets
                .filter((widget) => {
                  // Hide perks widget for free users
                  if (widget.id === "perks" && dbUser?.tier === "free") {
                    return false;
                  }
                  return true;
                })
                .map((widget) => {
                  const content = WIDGET_RENDERERS[widget.id]?.(widget.effectiveSize);
                  if (!content) return null;
                  const size = BENTO_SIZES[widget.effectiveSize];
                  return (
                    <BentoCell key={widget.id} $cols={size.cols}>
                      <WidgetTracker widgetId={widget.id}>{content}</WidgetTracker>
                    </BentoCell>
                  );
                })}
            </BentoWidgetGrid>
          </FadeUp>

          {/* Tier promo for free users */}
          {dbUser?.tier === "free" && (
            <TierPromo forwardedAs="section">
              <TierPromoContent>
                <TierPromoTitle>unlock more with Super Legend</TierPromoTitle>
                <TierPromoDescription>
                  Early access, exclusive Discord channels, and Vault downloads
                </TierPromoDescription>
              </TierPromoContent>
              <Button href="/support" size="sm">
                see the perks
              </Button>
            </TierPromo>
          )}

          <FeedSection>
            <SectionHeader
              title="for you"
              lede="Picked from what you have been reading and watching."
              link={{ href: "/learn", label: "explore all →" }}
            />

            {isLoading ? <HomeFeedSkeleton /> : <HomeFeed posts={articlePosts} />}

            {/* Infinite scroll trigger */}
            {hasPosts && (
              <LoadMoreTrigger ref={loadMoreRef}>
                {isLoadingMore && <LoadingSpinner />}
              </LoadMoreTrigger>
            )}
          </FeedSection>
        </Column>
        <HomeColophon />
      </Page>
    </>
  );
}

/* No background of its own: the site-wide lava veil shows through */
const Page = styled.div`
  position: relative;
  /* the star dust is page-sized; never let it widen the page */
  overflow-x: clip;
  min-height: 100vh;
  padding-top: calc(72px + env(safe-area-inset-top));
  padding-bottom: 0;
`;

/* The same wide column as the signed-out homepage, so both share one left edge */
const Column = styled.div`
  width: min(100% - 2 * var(--gutter), var(--col-wide));
  margin-inline: auto;
`;

const Welcome = styled(FadeUp)`
  display: flex;
  align-items: center;
  gap: 20px;
  padding-top: 12px;

  @media (max-width: 600px) {
    gap: 14px;
    padding-top: 4px;
  }
`;

const Avatar = styled.div`
  position: relative;
  flex-shrink: 0;
  width: 72px;
  height: 72px;
  border: 1px solid transparent;
  border-radius: 50%;
  box-shadow: var(--surface-shadow);

  img {
    display: block;
    width: 100%;
    height: 100%;
    border-radius: 50%;
    object-fit: cover;
  }

  &::after {
    ${glassRim}
  }

  @media (max-width: 600px) {
    width: 56px;
    height: 56px;
  }
`;

const WelcomeText = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  min-width: 0;
`;

const WelcomeName = styled.h1`
  margin: 0;
  font-family: var(--font-serif-display);
  font-style: italic;
  font-variation-settings: var(--fr-title);
  font-size: clamp(44px, 4vw + 24px, 80px);
  font-weight: 360;
  letter-spacing: -0.02em;
  line-height: 1;
  text-transform: lowercase;
  color: var(--ink);
  overflow-wrap: anywhere;
`;

const LevelRow = styled(FadeUp)`
  margin-top: 16px;
`;

const QuickAccessSection = styled(FadeUp)`
  margin: 32px 0 24px;
`;

const WidgetSection = styled(FadeUp)`
  margin-bottom: 16px;
`;

const FeedSection = styled.section`
  padding-top: calc(var(--section-gap) * 0.6);
`;

const LoadMoreTrigger = styled.div`
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-top: 24px;
`;

const LoadingSpinner = styled.div`
  width: 24px;
  height: 24px;
  border: 2px solid var(--hairline);
  border-top-color: var(--rose-fill);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;

  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }
`;

const TierPromo = styled(FadeUp)`
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  margin-top: 8px;
  padding: 22px 26px;
  background: var(--surface);
  border: 1px solid var(--surface-border);
  border-radius: var(--r-lg);
  box-shadow: var(--surface-shadow);

  @media (max-width: 600px) {
    flex-direction: column;
    align-items: flex-start;
  }
`;

const TierPromoContent = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;
`;

const TierPromoTitle = styled.span`
  font-family: var(--font-serif-display);
  font-style: italic;
  font-variation-settings: var(--fr-sub);
  font-size: 24px;
  font-weight: 420;
  letter-spacing: -0.01em;
  line-height: 1.1;
  color: var(--ink);
`;

const TierPromoDescription = styled.span`
  font-size: 14px;
  color: var(--ink-muted);
`;
