import { useQuery as useRQ } from "@tanstack/react-query";
import { Code2, Gamepad2, Users, Eye, Package } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, useMemo } from "react";
import styled from "styled-components";
import { getFeaturedGamesAction, getFeaturedSoftwareAction, getLiveStatAction } from "@/src/db/actions/queries";
import { WidgetContainer } from "./WidgetContainer";

// ============================================
// Software Widget (non-games)
// ============================================

interface SoftwareWidgetProps {
  software?: any[];
}

export function SoftwareWidget({ software: externalSoftware }: SoftwareWidgetProps = {}) {
  const { data: fetchedSoftware } = useRQ({
    queryKey: ["featuredSoftware"],
    queryFn: () => getFeaturedSoftwareAction(),
    enabled: !externalSoftware,
    staleTime: 60_000,
  });
  const featured = externalSoftware ?? fetchedSoftware;

  // Sort by order (hero first), then by name
  const sortedSoftware = useMemo(() => {
    if (!featured) return [];
    return [...featured].sort((a, b) => {
      // Items with order come first, sorted by order
      if (typeof a.order === "number" && typeof b.order === "number") {
        return a.order - b.order;
      }
      if (typeof a.order === "number") return -1;
      if (typeof b.order === "number") return 1;
      return a.name.localeCompare(b.name);
    });
  }, [featured]);

  const getHref = (software: NonNullable<typeof featured>[number]) => {
    if (software.openExternally) {
      if (software.links?.website) return software.links.website;
      if (software.links?.github) return software.links.github;
    }
    return "/projects";
  };

  // Separate hero and regular cards, limit to 3 total
  const heroCard = sortedSoftware.find((sw) => typeof sw.order === "number" && sw.order === 0);
  const maxRegularCards = heroCard ? 2 : 3;
  const regularCards = sortedSoftware
    .filter((sw) => !(typeof sw.order === "number" && sw.order === 0))
    .slice(0, maxRegularCards);

  return (
    <WidgetContainer title="Software" icon={<Code2 size={16} />} headerAction={<Link href="/projects">View all</Link>}>
      <SoftwareWidgetContent>
        {/* Hero card - full width */}
        {heroCard && (() => {
          const href = getHref(heroCard);
          const isExternal = href.startsWith("http");
          const accent = heroCard.accentColor ?? "var(--lilac)";
          const isComingSoon = heroCard.status === "coming-soon";
          const statusMap: Record<string, "active" | "beta" | "soon"> = {
            "active": "active",
            "beta": "beta",
            "coming-soon": "soon",
          };
          const statusLabel: Record<string, string> = {
            "active": "Active",
            "beta": "WIP",
            "coming-soon": "Idea",
          };

          return (
            <SoftwareHeroCard
              key={heroCard.id}
              href={isComingSoon ? undefined : href}
              target={isExternal ? "_blank" : undefined}
              rel={isExternal ? "noopener noreferrer" : undefined}
              $accent={accent}
              $comingSoon={isComingSoon}
              $heroBanner={heroCard.bannerUrl}
            >
              <SoftwareHeroContent>
                <SoftwareBadgeRow>
                  <SoftwareBadge $color={accent}>{heroCard.type}</SoftwareBadge>
                  {heroCard.status !== "archived" && (
                    <SoftwareStatusBadge $status={statusMap[heroCard.status] ?? "active"}>
                      {statusLabel[heroCard.status] ?? heroCard.status}
                    </SoftwareStatusBadge>
                  )}
                </SoftwareBadgeRow>
                <SoftwareHeroTitleRow>
                  {heroCard.logoUrl && (
                    <SoftwareHeroIcon>
                      <img src={heroCard.logoUrl} alt={heroCard.name} style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: 8 }} />
                    </SoftwareHeroIcon>
                  )}
                  <SoftwareHeroTitle>{heroCard.name}</SoftwareHeroTitle>
                </SoftwareHeroTitleRow>
                <SoftwareHeroDesc>{heroCard.shortDescription}</SoftwareHeroDesc>
              </SoftwareHeroContent>
            </SoftwareHeroCard>
          );
        })()}

        {/* Regular cards in a 2-column grid */}
        <SoftwareGrid>
          {regularCards.map((software) => {
            const href = getHref(software);
            const isExternal = href.startsWith("http");
            const accent = software.accentColor ?? "var(--lilac)";
            const isComingSoon = software.status === "coming-soon";
            const hasBanner = !!software.bannerUrl;

            return (
              <SoftwareSmallCard
                key={software.id}
                href={isComingSoon ? undefined : href}
                target={isExternal ? "_blank" : undefined}
                rel={isExternal ? "noopener noreferrer" : undefined}
                $accent={accent}
                $comingSoon={isComingSoon}
                $hasBanner={hasBanner}
              >
                {hasBanner && <SoftwareCardBanner $src={software.bannerUrl!} />}
                <SoftwareSmallContent $hasBanner={hasBanner}>
                  {!hasBanner && (
                    <SoftwareSmallIcon $color={accent} $hasLogo={!!software.logoUrl}>
                      {software.logoUrl ? (
                        <img src={software.logoUrl} alt={software.name} style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: 8 }} />
                      ) : (
                        <Package size={20} />
                      )}
                    </SoftwareSmallIcon>
                  )}
                  <SoftwareSmallTitle>{software.name}</SoftwareSmallTitle>
                  <SoftwareSmallDesc>{software.shortDescription}</SoftwareSmallDesc>
                </SoftwareSmallContent>
              </SoftwareSmallCard>
            );
          })}
        </SoftwareGrid>
      </SoftwareWidgetContent>
    </WidgetContainer>
  );
}

// ============================================
// Games Widget (games only, with Roblox stats)
// ============================================

interface RobloxStats {
  visits: number;
  playing: number;
  favoritedCount: number;
}

interface GamesWidgetProps {
  games?: any[];
}

export function GamesWidget({ games: externalGames }: GamesWidgetProps = {}) {
  const { data: fetchedGames } = useRQ({
    queryKey: ["featuredGames"],
    queryFn: () => getFeaturedGamesAction(),
    enabled: !externalGames,
    staleTime: 60_000,
  });
  const featured = externalGames ?? fetchedGames;
  const { data: playerCountStat } = useRQ({
    queryKey: ["liveStat", "golfquest_players"],
    queryFn: () => getLiveStatAction("golfquest_players"),
    staleTime: 10_000,
  });
  const playerCount = typeof playerCountStat?.value === "number" ? playerCountStat.value : 0;

  // Roblox stats state
  const [robloxStats, setRobloxStats] = useState<Record<string, RobloxStats>>({});

  // Fetch Roblox stats on mount for games with universeId
  useEffect(() => {
    if (!featured) return;

    featured.forEach(async (game) => {
      if (game.robloxUniverseId) {
        try {
          const res = await fetch(`/api/roblox/universe-stats?universeId=${game.robloxUniverseId}`);
          if (res.ok) {
            const stats = await res.json();
            setRobloxStats((prev) => ({ ...prev, [game.slug]: stats }));
          }
        } catch (error) {
          console.error(`Failed to fetch Roblox stats for ${game.slug}:`, error);
        }
      }
    });
  }, [featured]);

  // Listen for WebSocket player count updates
  useEffect(() => {
    const wsUrl = process.env.NEXT_PUBLIC_NETVULO_WS_URL;
    if (!wsUrl) return;

    let ws: WebSocket | null = null;
    let reconnectTimeout: NodeJS.Timeout;

    const connect = () => {
      ws = new WebSocket(wsUrl);

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.event_type === "PLAYER_COUNT_UPDATE" && data.source === "golfquest") {
            // Update is handled by Convex subscription, but we could also handle it here
          }
        } catch (e) {
          // Ignore parse errors
        }
      };

      ws.onclose = () => {
        // Reconnect after 5 seconds
        reconnectTimeout = setTimeout(connect, 5000);
      };

      ws.onerror = () => {
        ws?.close();
      };
    };

    connect();

    return () => {
      clearTimeout(reconnectTimeout);
      ws?.close();
    };
  }, []);

  return (
    <WidgetContainer title="Games" icon={<Gamepad2 size={16} />}>
      <GamesList>
        {featured?.map((game) => {
          const stats = robloxStats[game.slug];
          const isGolfquest = game.slug === "golfquest";
          const currentPlayers = isGolfquest ? playerCount : (stats?.playing ?? 0);

          // Games with openExternally go to roblox/website
          const getGameHref = () => {
            if (game.openExternally) {
              if (game.links?.roblox) return game.links.roblox;
              if (game.links?.website) return game.links.website;
            }
            return "/projects";
          };
          const href = getGameHref();
          const isExternal = href.startsWith("http");

          return (
            <GameCard
              key={game.id}
              href={href}
              target={isExternal ? "_blank" : undefined}
              rel={isExternal ? "noopener noreferrer" : undefined}
            >
              <GameImageContainer $gradient={game.background || "var(--veil-fallback)"}>
                {game.bannerUrl ? (
                  <GameBannerImage src={game.bannerUrl} alt={game.name} />
                ) : (
                  <PlaceholderIcon>
                    <Gamepad2 size={28} />
                  </PlaceholderIcon>
                )}

                {/* Top-left gradient overlay for text */}
                <GameOverlay />

                {/* Title + stats in top-left */}
                <GameInfo>
                  <GameTitle>{game.name}</GameTitle>
                  <GameStatsRow>
                    {currentPlayers > 0 && (
                      <GameStat $highlight>
                        <PlayerDot />
                        <Users size={11} />
                        <span>{currentPlayers.toLocaleString()}</span>
                      </GameStat>
                    )}
                    {stats?.visits != null && (
                      <GameStat>
                        <Eye size={11} />
                        <span>{formatNumber(stats.visits)}</span>
                      </GameStat>
                    )}
                  </GameStatsRow>
                </GameInfo>

                {/* Status badges */}
                {game.status === "coming-soon" && (
                  <SoonOverlayTopRight>
                    <SoonLabel>soon™</SoonLabel>
                  </SoonOverlayTopRight>
                )}
                {game.status !== "active" && game.status !== "coming-soon" && (
                  <StatusBadgeTopRight $status={game.status}>
                    {game.status === "beta" ? "Beta" : game.status}
                  </StatusBadgeTopRight>
                )}
              </GameImageContainer>
            </GameCard>
          );
        })}
      </GamesList>
    </WidgetContainer>
  );
}

// Format large numbers (e.g., 1.2M, 500K)
function formatNumber(num: number): string {
  if (num >= 1_000_000) {
    return (num / 1_000_000).toFixed(1).replace(/\.0$/, "") + "M";
  }
  if (num >= 1_000) {
    return (num / 1_000).toFixed(1).replace(/\.0$/, "") + "K";
  }
  return num.toLocaleString();
}

// ============================================
// Shared styled components
// ============================================

/** An accent (hex or CSS var) at a given strength, for tints and borders */
const tint = (color: string, percent: number) =>
  `color-mix(in srgb, ${color} ${percent}%, transparent)`;

/* §7.5 pastel pill colours; mint has no token, so its spec values live here */
const MINT = "#9fe3c7";

const SoftwareWidgetContent = styled.div`
  display: flex;
  flex-direction: column;
  gap: 12px;
`;

const SoftwareGrid = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;

  @media (max-width: 480px) {
    grid-template-columns: 1fr;
  }
`;

/* the card recipe (spec §7.5): surface, hairline, static shadow, no backdrop-filter */
const SoftwareHeroCard = styled.a<{ $accent: string; $comingSoon?: boolean; $heroBanner?: string }>`
  position: relative;
  display: flex;
  flex-direction: column;
  border-radius: var(--r-md);
  background: var(--surface);
  border: 1px solid ${(props) => tint(props.$accent, 19)};
  box-shadow: var(--surface-shadow);
  text-decoration: none;
  color: var(--ink);
  overflow: hidden;
  transition:
    transform var(--dur-hover) var(--ease-silk),
    border-color var(--dur-micro) var(--ease-silk);
  cursor: ${(props) => (props.$comingSoon ? "default" : "pointer")};

  ${(props) => props.$heroBanner && `
    &::after {
      content: '';
      position: absolute;
      inset: 0;
      background-image: url(${props.$heroBanner});
      background-size: cover;
      background-position: center;
      z-index: 0;
      opacity: 0.35;
    }
  `}

  ${(props) => props.$comingSoon && `
    opacity: 0.7;
    border-style: dashed;
  `}

  @media (hover: hover) {
    &:hover {
      transform: ${(props) => (props.$comingSoon ? "none" : "translateY(-2px)")};
      border-color: ${(props) => tint(props.$accent, 38)};
    }
  }

  @media (prefers-reduced-motion: reduce) {
    &:hover {
      transform: none;
    }
  }
`;

const SoftwareHeroContent = styled.div`
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  padding: 1rem 1.25rem;
`;

const SoftwareHeroTitleRow = styled.div`
  display: flex;
  align-items: center;
  gap: 0.6rem;
  margin-bottom: 0.35rem;
`;

const SoftwareHeroIcon = styled.div`
  width: 36px;
  height: 36px;
  flex-shrink: 0;
  border-radius: var(--r-xs);
  overflow: hidden;
  box-shadow: 0 4px 12px rgba(20, 6, 24, 0.3);
`;

const SoftwareHeroTitle = styled.h3`
  margin: 0;
  font-family: var(--font-serif-display);
  font-variation-settings: "SOFT" 50;
  font-size: 1.3rem;
  font-weight: 560;
  letter-spacing: -0.01em;
  color: var(--ink);
`;

const SoftwareHeroDesc = styled.p`
  font-size: 0.8rem;
  color: var(--ink-muted);
  margin: 0;
  line-height: 1.4;
`;

const SoftwareBadgeRow = styled.div`
  display: flex;
  align-items: center;
  gap: 0.4rem;
  margin-bottom: 0.5rem;
  flex-wrap: wrap;
`;

const SoftwareBadge = styled.span<{ $color: string }>`
  display: inline-flex;
  align-items: center;
  height: 20px;
  padding: 0 8px;
  font-family: var(--font-sans);
  font-size: 10.5px;
  font-weight: 600;
  line-height: 1;
  text-transform: lowercase;
  border-radius: var(--r-pill);
  background: ${(props) => tint(props.$color, 14)};
  color: ${(props) => props.$color};
`;

const SoftwareStatusBadge = styled.span<{ $status: "active" | "soon" | "beta" }>`
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 20px;
  padding: 0 8px;
  font-family: var(--font-sans);
  font-size: 10.5px;
  font-weight: 600;
  line-height: 1;
  text-transform: lowercase;
  border-radius: var(--r-pill);
  background: ${(props) =>
    props.$status === "active"
      ? "rgba(159, 227, 199, 0.14)"
      : props.$status === "beta"
        ? tint("var(--honey-fill)", 18)
        : tint("var(--ink)", 6)};
  color: ${(props) =>
    props.$status === "active"
      ? MINT
      : props.$status === "beta"
        ? "var(--honey)"
        : "var(--ink-muted)"};

  ${(props) =>
    props.$status === "active" &&
    `
    [data-theme="light"] & {
      color: var(--mint);
      background: rgba(30, 107, 82, 0.1);
    }
  `}

  &::before {
    content: '';
    width: 4px;
    height: 4px;
    border-radius: 50%;
    background: currentColor;
  }
`;

const SoftwareSmallCard = styled.a<{ $accent: string; $comingSoon?: boolean; $hasBanner?: boolean }>`
  position: relative;
  display: flex;
  flex-direction: column;
  min-height: ${(props) => props.$hasBanner ? "auto" : "100px"};
  border-radius: var(--r-md);
  background: var(--surface);
  border: 1px solid ${(props) => tint(props.$accent, 15)};
  box-shadow: var(--surface-shadow);
  text-decoration: none;
  color: var(--ink);
  overflow: hidden;
  transition:
    transform var(--dur-hover) var(--ease-silk),
    border-color var(--dur-micro) var(--ease-silk);
  cursor: ${(props) => (props.$comingSoon ? "default" : "pointer")};

  ${(props) => props.$comingSoon && `
    opacity: 0.65;
    border-style: dashed;
  `}

  @media (hover: hover) {
    &:hover {
      transform: ${(props) => (props.$comingSoon ? "none" : "translateY(-2px)")};
      border-color: ${(props) => tint(props.$accent, 31)};
    }
  }

  @media (prefers-reduced-motion: reduce) {
    &:hover {
      transform: none;
    }
  }
`;

const SoftwareCardBanner = styled.div<{ $src: string }>`
  position: relative;
  width: 100%;
  height: 80px;
  background-image: url(${(props) => props.$src});
  background-size: cover;
  background-position: center;
  flex-shrink: 0;

  &::after {
    content: '';
    position: absolute;
    inset: 0;
    background: linear-gradient(to bottom, transparent 20%, color-mix(in srgb, var(--bg-raised) 95%, transparent) 100%);
  }
`;

const SoftwareSmallContent = styled.div<{ $hasBanner?: boolean }>`
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  padding: ${(props) => props.$hasBanner ? "0.6rem 0.8rem 0.8rem" : "0.8rem"};
  ${(props) => props.$hasBanner && "margin-top: -1rem;"}
  flex: 1;
`;

const SoftwareSmallIcon = styled.div<{ $color: string; $hasLogo?: boolean }>`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  background: ${(props) => props.$hasLogo ? "transparent" : tint(props.$color, 8)};
  border: ${(props) => props.$hasLogo ? "none" : `1px solid ${tint(props.$color, 19)}`};
  border-radius: var(--r-xs);
  color: ${(props) => props.$color};
  margin-bottom: 0.5rem;
  overflow: hidden;
`;

const SoftwareSmallTitle = styled.h4`
  margin: 0 0 0.2rem 0;
  font-family: var(--font-serif-display);
  font-variation-settings: "SOFT" 50;
  font-size: 1rem;
  font-weight: 560;
  letter-spacing: -0.01em;
  color: var(--ink);
`;

const SoftwareSmallDesc = styled.p`
  font-size: 0.72rem;
  color: var(--ink-muted);
  margin: 0;
  line-height: 1.35;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
`;

const GamesList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 12px;
`;

const GameCard = styled(Link)`
  display: block;
  border-radius: var(--r-md);
  overflow: hidden;
  text-decoration: none;
  transition: transform var(--dur-hover) var(--ease-silk);

  @media (hover: hover) {
    &:hover {
      transform: translateY(-2px);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    &:hover {
      transform: none;
    }
  }
`;

const GameImageContainer = styled.div<{ $gradient?: string }>`
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 9;
  background: var(--surface);
  border: 1px solid var(--surface-border);
  border-radius: var(--r-md);
  overflow: hidden;
  ${(p) => p.$gradient && `background: ${p.$gradient};`}
`;

const GameBannerImage = styled.img`
  width: 100%;
  height: 100%;
  object-fit: cover;
`;

/* the photo-overlay gradient (spec §7.5): white text sits on it in both modes */
const GameOverlay = styled.div`
  position: absolute;
  inset: 0;
  background: linear-gradient(135deg, rgba(20, 11, 23, 0.78) 0%, rgba(20, 11, 23, 0.35) 40%, transparent 70%);
  pointer-events: none;
`;

const GameInfo = styled.div`
  position: absolute;
  top: 10px;
  left: 12px;
  z-index: 2;
  display: flex;
  flex-direction: column;
  gap: 4px;
`;

const GameTitle = styled.h4`
  margin: 0;
  font-family: var(--font-serif-display);
  font-variation-settings: "SOFT" 50;
  font-size: 18px;
  font-weight: 560;
  letter-spacing: -0.01em;
  color: var(--paper);
  text-shadow: 0 1px 3px rgba(20, 6, 24, 0.5);
`;

const GameStatsRow = styled.div`
  display: flex;
  gap: 10px;
  align-items: center;
`;

const GameStat = styled.div<{ $highlight?: boolean }>`
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  color: ${(p) => (p.$highlight ? MINT : "rgba(255, 253, 251, 0.82)")};
  text-shadow: 0 1px 2px rgba(20, 6, 24, 0.5);

  svg {
    opacity: 0.9;
  }
`;

const PlayerDot = styled.div`
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: ${MINT};
`;

/* sits on the banner, so it keeps the photo-overlay colours in both modes */
const StatusBadge = styled.div<{ $status?: string }>`
  position: absolute;
  top: 8px;
  left: 8px;
  height: 20px;
  display: inline-flex;
  align-items: center;
  padding: 0 8px;
  border-radius: var(--r-pill);
  font-family: var(--font-sans);
  font-size: 10.5px;
  font-weight: 600;
  line-height: 1;
  text-transform: lowercase;
  z-index: 2;
  background: rgba(20, 11, 23, 0.78);
  color: var(--paper);
`;

const StatusBadgeTopRight = styled(StatusBadge)`
  top: 8px;
  left: auto;
  right: 8px;
`;

const SoonOverlay = styled.div`
  position: absolute;
  inset: 0;
  background: linear-gradient(225deg, rgba(20, 11, 23, 0.65) 0%, rgba(20, 11, 23, 0.25) 30%, transparent 55%);
  z-index: 2;
  display: flex;
  align-items: flex-start;
  justify-content: flex-end;
  padding: 8px 12px;
  pointer-events: none;
`;

const SoonOverlayTopRight = styled(SoonOverlay)``;

/* the Shantell "soon!" tag from the compact tiles (spec §7.6) */
const SoonLabel = styled.span`
  display: inline-block;
  font-family: var(--font-hand);
  font-variation-settings: var(--hand-axes);
  font-size: 20px;
  font-weight: 500;
  line-height: 1.2;
  color: var(--honey-fill);
  rotate: 6deg;
`;

const PlaceholderIcon = styled.div`
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--ink-faint);
`;
