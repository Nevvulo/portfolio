import { useQuery as useRQ } from "@tanstack/react-query";
import { Play } from "lucide-react";
import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import Script from "next/script";
import { useEffect, useState } from "react";
import styled, { keyframes, useTheme } from "styled-components";
import { SkeletonImage } from "@/components/blog/skeleton-image";
import { PageFooter } from "@/components/editorial/Colophon";
import { PageHeader } from "@/components/editorial/PageHeader";
import { SectionHeader } from "@/components/editorial/SectionHeader";
import { DrawOnLine } from "@/components/motion/DrawOn";
import { FadeUp, FadeUpGroup } from "@/components/motion/FadeUp";
import type { ThemeMode } from "@/constants/theme";
import { useVeil } from "@/lib/veil-store";
import { getPostsForBento as getPostsForBentoAction } from "@/src/db/client/queries";
import { SimpleNavbar } from "../../components/navbar/simple";
import type { DiscordWidget } from "../../types/discord";
import { fetchDiscordWidget } from "../../utils/discord-widget";
import { checkTwitchLiveStatus } from "../../utils/twitch";

interface LivePageProps {
  discordWidget: DiscordWidget | null;
  isLive: boolean;
}

/** The first content block follows the PageHeader entrance (spec §5.4) */
const FIRST_BLOCK_DELAY_MS = 420;
/** Link rows on screen at load follow the two embeds (420 and 490ms) */
const ROWS_ENTRANCE_DELAY_MS = 560;
/** "say hi" row entrance (spec §9.6): hairline draws, then the text at +150ms, 50ms apart */
const ROW_TEXT_LAG_MS = 150;
const ROW_STAGGER_MS = 50;

/** The visitor's theme, as the head boot script set it on <html> before first paint */
const documentTheme = (): ThemeMode =>
  document.documentElement.dataset.theme === "light" ? "light" : "dark";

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

export default function LivePage({ discordWidget, isLive }: LivePageProps) {
  const router = useRouter();
  useVeil({ intensity: 0.6, dimTo: 0.72, motion: "live", warm: 0, heroBoost: false });
  const entering = useEntering();
  const rowsDelay = entering ? ROWS_ENTRANCE_DELAY_MS : 0;

  // The Discord widget only has a light and a dark skin, and the server can't
  // know which one the visitor sees, so the iframe loads once the client has
  // read the theme (and reloads if it is toggled).
  const { mode } = useTheme();
  const [widgetTheme, setWidgetTheme] = useState<ThemeMode | null>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: `mode` is the trigger; the theme itself is read from the document
  useEffect(() => {
    setWidgetTheme(documentTheme());
  }, [mode]);

  // Allow ?mockLive=true to simulate live state for testing
  const mockLive = router.query.mockLive === "true";
  const effectiveIsLive = mockLive || isLive;

  // Get video posts (YouTube content)
  const { data: posts } = useRQ({
    queryKey: ["posts", "bento"],
    queryFn: () => getPostsForBentoAction(),
  });

  // Filter to only video content client-side
  const videoPosts = posts?.filter((p) => p.contentType === "video") ?? [];

  const onlineCount = discordWidget?.presence_count || 0;

  const linkRows = [
    { name: "twitch", meta: "@Nevvulo", href: "https://twitch.tv/Nevvulo" },
    {
      name: "discord",
      meta: onlineCount > 0 ? `${onlineCount} online` : "Join Discord",
      href: "https://discord.gg/nevulo",
    },
    { name: "youtube", meta: "@Nevvulo", href: "https://youtube.com/@Nevvulo" },
  ];

  return (
    <PageWrapper>
      <SimpleNavbar />
      <PageHeader
        title="live"
        annotation="come hang out"
        lede="Streams on Twitch, videos on YouTube and a Discord to hang out in between."
      />

      <MainContent>
        {/* Full Width Embeds Section */}
        <EmbedsWrapper immediate baseDelay={FIRST_BLOCK_DELAY_MS} variant="lift">
          <TwitchEmbedContainer $isLive={effectiveIsLive}>
            {effectiveIsLive && (
              <LiveIndicator>
                <LiveDot aria-hidden="true" />
                live{mockLive && " (mock)"}
              </LiveIndicator>
            )}
            {/* biome-ignore lint/correctness/useUniqueElementIds: fixed id is targeted by the Twitch embed script (getElementById / Twitch.Embed) and #twitch-embed CSS */}
            <div id="twitch-embed" />
          </TwitchEmbedContainer>
          <DiscordWidgetContainer>
            {widgetTheme && (
              <DiscordWidgetFrame
                src={`https://discord.com/widget?id=363516708062756886&theme=${widgetTheme}`}
                width="100%"
                height="100%"
                sandbox="allow-popups allow-popups-to-escape-sandbox allow-same-origin allow-scripts"
              />
            )}
          </DiscordWidgetContainer>
        </EmbedsWrapper>

        {/* Where to find me: typographic link rows */}
        <LinkRows>
          {linkRows.map((row, i) => (
            <LinkRow key={row.name}>
              <RowRule delay={rowsDelay + i * ROW_STAGGER_MS} />
              <FadeUp size="sm" delay={rowsDelay + ROW_TEXT_LAG_MS + i * ROW_STAGGER_MS}>
                <RowLink href={row.href} target="_blank" rel="noopener noreferrer">
                  <RowName>{row.name}</RowName>
                  <RowMeta>
                    {row.meta}
                    <RowGlyph aria-hidden="true">↗</RowGlyph>
                  </RowMeta>
                </RowLink>
              </FadeUp>
            </LinkRow>
          ))}
        </LinkRows>

        {/* Videos Section */}
        <VideosSection>
          <SectionHeader title="recent videos" />

          {videoPosts.length === 0 ? (
            <FadeUp>
              <EmptyState>
                <EmptyTitle>No videos yet</EmptyTitle>
                <EmptyNote>Check back soon for new content!</EmptyNote>
              </EmptyState>
            </FadeUp>
          ) : (
            <VideosGrid pattern="diagonal" columns="auto" variant="lift">
              {videoPosts.map((video) => (
                <VideoCard key={video.id} href={`/learn/${video.slug}`}>
                  <VideoThumbnail>
                    {/* SkeletonImage leaves a tinted tile, not broken-image alt
                        text, when a thumbnail never arrives. hqdefault exists
                        for every public video; maxresdefault often doesn't. */}
                    {video.coverImage || video.youtubeId ? (
                      <SkeletonImage
                        src={
                          video.coverImage ||
                          `https://img.youtube.com/vi/${video.youtubeId}/hqdefault.jpg`
                        }
                        alt={video.title}
                        fill
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 360px"
                        style={{ objectFit: "cover" }}
                      />
                    ) : (
                      <PlaceholderThumbnail />
                    )}
                    <PlayOverlay>
                      <PlayButton>
                        <Play size={22} fill="currentColor" />
                      </PlayButton>
                    </PlayOverlay>
                    {video.readTimeMins && (
                      <DurationBadge>
                        {video.readTimeMins < 60
                          ? `${video.readTimeMins}:00`
                          : `${Math.floor(video.readTimeMins / 60)}:${String(video.readTimeMins % 60).padStart(2, "0")}:00`}
                      </DurationBadge>
                    )}
                  </VideoThumbnail>
                  <VideoInfo>
                    <VideoTitle>{video.title}</VideoTitle>
                    {video.description && <VideoDescription>{video.description}</VideoDescription>}
                    <VideoMeta>
                      {(video.labels as string[]).map((label) => (
                        <VideoLabel key={label}>{label}</VideoLabel>
                      ))}
                    </VideoMeta>
                  </VideoInfo>
                </VideoCard>
              ))}
            </VideosGrid>
          )}
        </VideosSection>
      </MainContent>

      <Script
        src="https://embed.twitch.tv/embed/v1.js"
        strategy="afterInteractive"
        onLoad={() => {
          // @ts-expect-error
          if (window.Twitch) {
            const embedContainer = document.getElementById("twitch-embed");
            if (embedContainer) {
              const width = embedContainer.offsetWidth;
              const height = embedContainer.offsetHeight;

              // @ts-expect-error
              new window.Twitch.Embed("twitch-embed", {
                width: width,
                height: height,
                channel: "Nevvulo",
                parent: ["nev.so", "www.nev.so", "localhost"],
                theme: documentTheme(),
                layout: "video-with-chat",
              });
            }
          }
        }}
      />

      <PageFooter />

      <Head key="live">
        <title>Live | Nevulo</title>
        <meta
          name="description"
          content="Watch streams, videos, and clips from Nevulo. Catch live streams on Twitch and past videos on YouTube."
        />
        <meta property="og:title" content="Live | Nevulo" />
        <meta property="og:description" content="Watch streams, videos, and clips from Nevulo." />
        <meta property="og:url" content="https://nev.so/live" />
        <meta property="og:site_name" content="Nevulo" />
        <meta
          property="og:image"
          content="https://nev.so/api/og?title=Live&subtitle=Streams%20and%20Content"
        />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Live | Nevulo" />
        <meta name="twitter:description" content="Watch streams, videos, and clips from Nevulo." />
        <meta
          name="twitter:image"
          content="https://nev.so/api/og?title=Live&subtitle=Streams%20and%20Content"
        />
      </Head>
    </PageWrapper>
  );
}

export async function getStaticProps() {
  const [discordWidget, isLive] = await Promise.all([
    fetchDiscordWidget(),
    checkTwitchLiveStatus(),
  ]);

  return {
    props: {
      discordWidget,
      isLive,
    },
    revalidate: 60,
  };
}

const PageWrapper = styled.div`
  min-height: 100vh;
  width: 100%;
  display: flex;
  flex-direction: column;
`;

const MainContent = styled.main`
  flex: 1;
  width: min(100% - 2 * var(--gutter), var(--col-wide));
  margin: 0 auto;
  /* the page footer brings its own gap */
`;

// ---------------------------------------------------------------------------
// Embeds
// ---------------------------------------------------------------------------

const EmbedsWrapper = styled(FadeUpGroup)`
  display: grid;
  grid-template-columns: minmax(0, 1fr) 320px;
  gap: 20px;

  @media (max-width: 1000px) {
    grid-template-columns: minmax(0, 1fr);
  }
`;

const TwitchEmbedContainer = styled.div<{ $isLive?: boolean }>`
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 9;
  border-radius: var(--r-lg);
  overflow: hidden;
  background: var(--bg-deep);
  border: 1px solid
    ${(props) =>
      props.$isLive ? "color-mix(in srgb, var(--rose) 55%, transparent)" : "var(--surface-border)"};
  box-shadow: var(--surface-shadow);

  #twitch-embed {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
  }

  iframe {
    display: block;
    border: 0;
  }

  @media (max-width: 1000px) {
    min-height: 300px;
  }
`;

/* sits on the (always dark) stream, so it keeps the photo-overlay colours in both modes */
const LiveIndicator = styled.div`
  position: absolute;
  top: 12px;
  left: 12px;
  z-index: 10;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 28px;
  padding: 0 12px 0 10px;
  border-radius: var(--r-pill);
  background: rgba(20, 11, 23, 0.78);
  color: var(--paper);
  font-family: var(--font-sans);
  font-size: 13px;
  font-weight: 600;
  line-height: 1;
`;

const livePing = keyframes`
  from {
    transform: scale(1);
    opacity: 0.6;
  }
  to {
    transform: scale(1.6);
    opacity: 0;
  }
`;

/* the one status loop allowed on this page: a ring that swells and fades */
const LiveDot = styled.span`
  position: relative;
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--rose-fill);

  &::after {
    content: "";
    position: absolute;
    inset: 0;
    border-radius: inherit;
    background: inherit;
    opacity: 0;
  }

  @media (prefers-reduced-motion: no-preference) {
    &::after {
      animation: ${livePing} 1.6s var(--ease-sway) infinite;
    }
  }
`;

/* stretches to the stream's height on desktop */
const DiscordWidgetContainer = styled.div`
  position: relative;
  min-height: 360px;
  border-radius: var(--r-lg);
  overflow: hidden;
  background: var(--surface);
  border: 1px solid var(--surface-border);
  box-shadow: var(--surface-shadow);

  @media (max-width: 1000px) {
    min-height: 400px;
  }
`;

const DiscordWidgetFrame = styled.iframe`
  position: absolute;
  inset: 0;
  display: block;
  border: none;
  width: 100%;
  height: 100%;
`;

// ---------------------------------------------------------------------------
// Link rows (the "say hi" recipe, spec §9.6)
// ---------------------------------------------------------------------------

const LinkRows = styled.ul`
  margin: clamp(48px, 6vw, 72px) 0 0;
  padding: 0;
  list-style: none;
`;

const LinkRow = styled.li`
  position: relative;
`;

const RowRule = styled(DrawOnLine)`
  height: 1px;
  background: var(--hairline);
`;

const RowName = styled.span`
  display: inline-block;
  font-family: var(--font-serif-display);
  font-variation-settings: var(--fr-title);
  font-size: clamp(32px, 4vw, 48px);
  font-weight: 340;
  letter-spacing: -0.02em;
  line-height: 1.1;
  text-transform: lowercase;
  color: var(--ink);
  transition:
    transform var(--dur-hover) var(--ease-silk),
    color var(--dur-micro) var(--ease-silk);
`;

const RowGlyph = styled.span`
  display: inline-block;
  margin-left: 8px;
  opacity: 0;
  transition:
    opacity var(--dur-micro) var(--ease-silk),
    transform var(--dur-hover) var(--ease-silk);
`;

const RowMeta = styled.span`
  flex: none;
  font-family: var(--font-sans);
  font-size: 15px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  color: var(--ink-faint);
  text-align: right;
`;

const RowLink = styled.a`
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 24px;
  padding: 18px 0;
  text-decoration: none;

  &:focus-visible ${RowGlyph} {
    opacity: 1;
  }

  @media (hover: hover) {
    &:hover ${RowName} {
      transform: translateX(8px);
      color: var(--rose);
    }

    &:hover ${RowGlyph} {
      opacity: 1;
      transform: translate(2px, -2px);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    &:hover ${RowName}, &:hover ${RowGlyph} {
      transform: none;
    }
  }

  @media (max-width: 520px) {
    flex-direction: column;
    gap: 4px;

    ${RowMeta} {
      text-align: left;
    }
  }
`;

// ---------------------------------------------------------------------------
// Videos
// ---------------------------------------------------------------------------

const VideosSection = styled.section`
  padding-top: var(--section-gap);
`;

const EmptyState = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding: 56px 24px;
  border-radius: var(--r-lg);
  border: 1px dashed var(--hairline-strong);
  text-align: center;
`;

const EmptyTitle = styled.p`
  margin: 0;
  font-family: var(--font-serif-display);
  font-style: italic;
  font-variation-settings: var(--fr-sub);
  font-size: 28px;
  font-weight: 400;
  line-height: 1.2;
  text-transform: lowercase;
  color: var(--ink);
`;

const EmptyNote = styled.p`
  margin: 0;
  font-family: var(--font-hand);
  font-variation-settings: var(--hand-axes);
  font-size: 17px;
  font-weight: 450;
  line-height: 1.2;
  text-transform: lowercase;
  color: var(--rose);
  rotate: -2deg;
`;

const VideosGrid = styled(FadeUpGroup)`
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 24px;

  @media (max-width: 1024px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  @media (max-width: 640px) {
    grid-template-columns: minmax(0, 1fr);
  }
`;

const VideoThumbnail = styled.div`
  position: relative;
  aspect-ratio: 16 / 9;
  border-radius: var(--r-md);
  overflow: hidden;
  isolation: isolate;
  background: var(--bg-deep);

  img {
    transition: transform 600ms var(--ease-silk);
  }
`;

const PlayOverlay = styled.div`
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(20, 11, 23, 0.32);
  opacity: 0;
  transition: opacity var(--dur-micro) var(--ease-silk);
`;

const PlayButton = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 52px;
  height: 52px;
  padding-left: 3px;
  border-radius: 50%;
  background: var(--paper);
  color: var(--paper-ink);
  transform: scale(0.9);
  transition: transform var(--dur-hover) var(--ease-silk);
`;

const VideoCard = styled(Link)`
  position: relative;
  display: flex;
  flex-direction: column;
  padding: 10px;
  border-radius: var(--r-lg);
  background: var(--surface);
  border: 1px solid var(--surface-border);
  box-shadow: var(--surface-shadow);
  text-decoration: none;
  color: var(--ink);
  transition: transform 420ms var(--ease-silk);

  &::after {
    content: "";
    position: absolute;
    inset: -1px;
    border-radius: inherit;
    border: 1px solid color-mix(in srgb, var(--rose) 45%, transparent);
    box-shadow: 0 22px 44px -26px var(--glow-rose);
    opacity: 0;
    transition: opacity var(--dur-hover) var(--ease-silk);
    pointer-events: none;
  }

  &:focus-visible::after,
  &:focus-visible ${PlayOverlay} {
    opacity: 1;
  }

  @media (hover: hover) {
    &:hover {
      transform: translateY(-4px);
    }

    &:hover::after,
    &:hover ${PlayOverlay} {
      opacity: 1;
    }

    &:hover ${VideoThumbnail} img {
      transform: scale(1.03);
    }

    &:hover ${PlayButton} {
      transform: scale(1);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    &,
    &:hover,
    &:hover ${VideoThumbnail} img,
    &:hover ${PlayButton} {
      transform: none;
    }
  }
`;

const PlaceholderThumbnail = styled.div`
  width: 100%;
  height: 100%;
  background: var(--veil-fallback);
`;

const DurationBadge = styled.span`
  position: absolute;
  bottom: 8px;
  right: 8px;
  padding: 3px 8px;
  border-radius: var(--r-pill);
  background: rgba(20, 11, 23, 0.82);
  color: var(--paper);
  font-family: var(--font-sans);
  font-size: 11.5px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  line-height: 1.2;
`;

const VideoInfo = styled.div`
  padding: 14px 6px 6px;
`;

const VideoTitle = styled.h3`
  margin: 0 0 6px;
  font-family: var(--font-serif-display);
  font-variation-settings: "SOFT" 50;
  font-size: 20px;
  font-weight: 560;
  letter-spacing: -0.01em;
  line-height: 1.2;
  color: var(--ink);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
`;

const VideoDescription = styled.p`
  margin: 0 0 12px;
  font-family: var(--font-sans);
  font-size: 14.5px;
  line-height: 1.5;
  color: var(--ink-muted);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
`;

const VideoMeta = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
`;

const VideoLabel = styled.span`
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
  color: var(--lilac);
  background: color-mix(in srgb, var(--lilac) 14%, transparent);
`;
