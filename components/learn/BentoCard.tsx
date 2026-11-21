"use client";

import { faClock, faPlay, faTimes } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Link from "next/link";
import { useState } from "react";
import styled, { css } from "styled-components";
import { BadgeType } from "../../constants/badges";
import { SupporterBadge } from "../badges/supporter-badge";
import { SkeletonImage } from "../blog/skeleton-image";

// Types
type BentoSize = "small" | "medium" | "large" | "banner" | "featured";
type ContentType = "article" | "video" | "news" | "opinion";
type Difficulty = "beginner" | "intermediate" | "advanced";

type Visibility = "public" | "members" | "tier1" | "tier2";

export interface BentoCardProps {
  id: number;
  slug: string;
  title: string;
  description: string;
  contentType: ContentType;
  coverImage?: string;
  youtubeId?: string;
  labels: string[];
  difficulty?: Difficulty;
  readTimeMins?: number;
  bentoSize: BentoSize;
  viewCount: number;
  publishedAt?: Date | string | null;
  visibility?: Visibility;
  author?: {
    displayName: string;
    avatarUrl?: string;
  } | null;
}

/**
 * Article cards for the bento grids (/, /learn, recommendations). Card recipe
 * per spec §7.5: --surface with a hairline border and a static shadow; image
 * cards carry white type on a plum shade in both modes (those layers set
 * `data-theme="dark"` so their tokens resolve dark). Hover lifts the card,
 * fades in a rose highlight border and eases the image in a touch.
 */
export function BentoCard(props: BentoCardProps) {
  const {
    bentoSize,
    slug,
    title,
    description,
    coverImage,
    contentType,
    youtubeId,
    labels,
    difficulty,
    readTimeMins,
    publishedAt,
    visibility,
  } = props;
  const [isPlaying, setIsPlaying] = useState(false);
  const isTierLocked = visibility === "tier1" || visibility === "tier2";

  const isVideo = contentType === "video";
  const isNews = contentType === "news";
  const thumbnail =
    // hqdefault exists for every public video; maxresdefault is missing for most Shorts
    isVideo && youtubeId ? `https://img.youtube.com/vi/${youtubeId}/hqdefault.jpg` : coverImage;
  const topic = labels[0]?.replace(/-/g, " ");

  const handleVideoClick = (e: React.MouseEvent) => {
    if (isVideo && youtubeId) {
      e.preventDefault();
      setIsPlaying(true);
    }
  };

  const handleCloseVideo = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsPlaying(false);
  };

  const videoPlayer = (
    <>
      <VideoEmbed
        src={`https://www.youtube.com/embed/${youtubeId}?autoplay=1`}
        title={title}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
      />
      <CloseButton onClick={handleCloseVideo} aria-label="Close video">
        <FontAwesomeIcon icon={faTimes} />
      </CloseButton>
    </>
  );

  const meta = (
    <>
      {difficulty && <DifficultyBadge $difficulty={difficulty}>{difficulty}</DifficultyBadge>}
      {topic && <TopicPill>{topic}</TopicPill>}
    </>
  );

  const readTime = readTimeMins ? (
    <ReadTime>
      <FontAwesomeIcon icon={faClock} size="xs" /> {readTimeMins} min
    </ReadTime>
  ) : null;

  // News posts always use compact news card style
  if (isNews) {
    const newsDate = publishedAt ? new Date(publishedAt) : null;
    const isFeatured = bentoSize === "featured";
    return (
      <NewsWrapper href={`/learn/${slug}`} prefetch={false} $size={bentoSize}>
        <NewsCard $featured={isFeatured}>
          {isTierLocked && <TierBadge tier={visibility as "tier1" | "tier2"} small />}
          {thumbnail && (
            <NewsImage $size={bentoSize} data-card-media="">
              <SkeletonImage alt={title} fill style={{ objectFit: "cover" }} src={thumbnail} />
            </NewsImage>
          )}
          <NewsContent $hasImage={!!thumbnail}>
            <NewsTitle $size={bentoSize}>{title}</NewsTitle>
            <NewsDesc $size={bentoSize}>{description}</NewsDesc>
            {newsDate && (
              <NewsDate>
                {newsDate.toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })}
              </NewsDate>
            )}
          </NewsContent>
        </NewsCard>
      </NewsWrapper>
    );
  }

  // Opinion posts use a distinct typographic card
  if (contentType === "opinion") {
    const opinionDate = publishedAt ? new Date(publishedAt) : null;
    return (
      <OpinionWrapper href={`/learn/${slug}`} prefetch={false} $size={bentoSize}>
        <OpinionCard>
          {isTierLocked && <TierBadge tier={visibility as "tier1" | "tier2"} small />}
          <OpinionBadge>opinion</OpinionBadge>
          <OpinionCardTitle $size={bentoSize}>{title}</OpinionCardTitle>
          <OpinionCardDesc>{description}</OpinionCardDesc>
          {opinionDate && (
            <OpinionCardDate>
              {opinionDate.toLocaleDateString("en-US", {
                month: "long",
                day: "numeric",
                year: "numeric",
              })}
            </OpinionCardDate>
          )}
        </OpinionCard>
      </OpinionWrapper>
    );
  }

  // Render based on size
  if (bentoSize === "featured") {
    return (
      <FeaturedWrapper href={`/learn/${slug}`} prefetch={false} onClick={handleVideoClick}>
        <FeaturedCard>
          {isTierLocked && <TierBadge tier={visibility as "tier1" | "tier2"} />}
          <FeaturedImage data-card-media="">
            {isPlaying && youtubeId ? (
              videoPlayer
            ) : (
              <>
                {thumbnail && (
                  <SkeletonImage
                    alt={title}
                    fill
                    style={{ objectFit: "cover" }}
                    src={thumbnail}
                    priority
                  />
                )}
                {isVideo && (
                  <PlayButton $large data-theme="dark">
                    <FontAwesomeIcon icon={faPlay} size="2x" />
                  </PlayButton>
                )}
                <ImageShade />
              </>
            )}
          </FeaturedImage>
          {!isPlaying && (
            <FeaturedContent data-theme="dark">
              <FeaturedLabel>featured</FeaturedLabel>
              <CardTitle $size="featured">{title}</CardTitle>
              <FeaturedDesc>{description}</FeaturedDesc>
              <CardMeta>
                {meta}
                {readTime}
              </CardMeta>
            </FeaturedContent>
          )}
        </FeaturedCard>
      </FeaturedWrapper>
    );
  }

  if (bentoSize === "large") {
    return (
      <LargeWrapper href={`/learn/${slug}`} prefetch={false} onClick={handleVideoClick}>
        <LargeCard>
          {isTierLocked && <TierBadge tier={visibility as "tier1" | "tier2"} />}
          {isPlaying && youtubeId ? (
            videoPlayer
          ) : (
            <>
              <LargeImage data-card-media="">
                {thumbnail && (
                  <SkeletonImage alt={title} fill style={{ objectFit: "cover" }} src={thumbnail} />
                )}
                {isVideo && (
                  <PlayButton data-theme="dark">
                    <FontAwesomeIcon icon={faPlay} />
                  </PlayButton>
                )}
              </LargeImage>
              <LargeContent>
                <CardTitle $size="large">{title}</CardTitle>
                <CardDesc>{description}</CardDesc>
                <CardMeta>
                  {meta}
                  {readTime}
                </CardMeta>
              </LargeContent>
            </>
          )}
        </LargeCard>
      </LargeWrapper>
    );
  }

  if (bentoSize === "banner") {
    return (
      <BannerWrapper href={`/learn/${slug}`} prefetch={false} onClick={handleVideoClick}>
        <BannerCard>
          {isTierLocked && <TierBadge tier={visibility as "tier1" | "tier2"} />}
          {isPlaying && youtubeId ? (
            videoPlayer
          ) : (
            <>
              <BannerImage data-card-media="">
                {thumbnail && (
                  <SkeletonImage alt={title} fill style={{ objectFit: "cover" }} src={thumbnail} />
                )}
                {isVideo && (
                  <PlayButton data-theme="dark">
                    <FontAwesomeIcon icon={faPlay} />
                  </PlayButton>
                )}
              </BannerImage>
              <BannerContent>
                <CardTitle $size="large">{title}</CardTitle>
                <CardDesc>{description}</CardDesc>
                <CardMeta>
                  {meta}
                  {readTime}
                </CardMeta>
              </BannerContent>
            </>
          )}
        </BannerCard>
      </BannerWrapper>
    );
  }

  if (bentoSize === "small") {
    return (
      <SmallWrapper href={`/learn/${slug}`} prefetch={false} onClick={handleVideoClick}>
        <SmallCard $isPlaying={isPlaying}>
          {isTierLocked && <TierBadge tier={visibility as "tier1" | "tier2"} small />}
          {isPlaying && youtubeId ? (
            videoPlayer
          ) : (
            <>
              <SmallImage data-card-media="">
                {thumbnail && (
                  <SkeletonImage alt={title} fill style={{ objectFit: "cover" }} src={thumbnail} />
                )}
                {isVideo && (
                  <PlayButton $small data-theme="dark">
                    <FontAwesomeIcon icon={faPlay} />
                  </PlayButton>
                )}
              </SmallImage>
              <SmallOverlay data-theme="dark">
                <SmallOverlayContent>
                  {(difficulty || topic) && <SmallMeta>{meta}</SmallMeta>}
                  <CardTitle $size="small">{title}</CardTitle>
                </SmallOverlayContent>
              </SmallOverlay>
            </>
          )}
        </SmallCard>
      </SmallWrapper>
    );
  }

  // Default: Medium card
  return (
    <MediumWrapper href={`/learn/${slug}`} prefetch={false} onClick={handleVideoClick}>
      <MediumCard>
        {isTierLocked && <TierBadge tier={visibility as "tier1" | "tier2"} />}
        {isPlaying && youtubeId ? (
          videoPlayer
        ) : (
          <>
            <MediumImage data-card-media="">
              {thumbnail && (
                <SkeletonImage alt={title} fill style={{ objectFit: "cover" }} src={thumbnail} />
              )}
              {isVideo && (
                <PlayButton data-theme="dark">
                  <FontAwesomeIcon icon={faPlay} />
                </PlayButton>
              )}
            </MediumImage>
            <MediumContent>
              <CardTitle $size="medium">{title}</CardTitle>
              <CardDesc $clamp={2} $small>
                {description}
              </CardDesc>
              <MediumMeta>
                {(difficulty || topic) && <MediumMetaRow>{meta}</MediumMetaRow>}
                {readTime}
              </MediumMeta>
            </MediumContent>
          </>
        )}
      </MediumCard>
    </MediumWrapper>
  );
}

// ========== VIDEO EMBED STYLES ==========
const VideoEmbed = styled.iframe`
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  border: none;
  z-index: 2;
`;

/** Plum glass used for controls laid over photos and video */
const PHOTO_CONTROL_BG = "rgba(20, 11, 23, 0.72)";
/** Spec §7.5 image text overlay (both modes: the type on photos is white) */
const IMAGE_SHADE =
  "linear-gradient(to top, rgba(20, 11, 23, 0.92), rgba(20, 11, 23, 0.55) 40%, transparent 70%)";

const CloseButton = styled.button`
  position: absolute;
  top: 10px;
  right: 10px;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: ${PHOTO_CONTROL_BG};
  border: none;
  color: var(--paper);
  cursor: pointer;
  z-index: 3;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background-color var(--dur-micro) var(--ease-silk);

  /* sized here: FontAwesome's own CSS only arrives after hydration in the App Router */
  svg {
    width: 14px;
    height: 14px;
  }

  &:hover {
    background: rgba(20, 11, 23, 0.9);
  }
`;

// ========== BASE STYLES ==========

/** The card surface: the box that carries the radius (Magnetize's ring lands here) */
const CardBase = styled.div`
  position: relative;
  border-radius: var(--r-lg);
  overflow: hidden;
  background: var(--surface);
  border: 1px solid var(--surface-border);
  box-shadow: var(--surface-shadow);
  cursor: pointer;
  height: 100%;
  min-height: 0;
  isolation: isolate;

  /* photo-card rim: a top-lit inner edge over the media, under the hover
     border (::after, z 5) */
  &::before {
    content: "";
    position: absolute;
    inset: 0;
    z-index: 4;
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
    z-index: 5;
    border-radius: inherit;
    border: 1px solid color-mix(in srgb, var(--rose) 50%, transparent);
    opacity: 0;
    transition: opacity var(--dur-hover) var(--ease-silk);
    pointer-events: none;
  }

  [data-card-media] img {
    transition: transform 600ms var(--ease-silk);
  }
`;

/** Every card's link is the grid item: it lifts, the card lights its border.
    It settles back more slowly than it lifts, presses in briefly, and a
    keyboard focus gets the same raised, lit state as hover. */
const cardLink = css`
  display: block;
  min-width: 0;
  text-decoration: none;
  color: inherit;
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

  &:focus-visible ${CardBase}::after {
    opacity: 1;
  }

  @media (hover: hover) {
    &:hover {
      transform: translateY(-4px);
      transition-duration: 420ms, 0.6s;
    }

    &:hover ${CardBase}::after {
      opacity: 1;
    }

    &:hover [data-card-media] img {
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
    &:focus-visible,
    &:hover [data-card-media] img {
      transform: none;
    }
  }
`;

// ========== GRID WRAPPERS (these are the grid items) ==========
/* Desktop is a 6-column grid in which every card spans 2 or 4 columns, so
   rows always fill; at 4 columns and below the spans are as before. */
const FeaturedWrapper = styled(Link)`
  ${cardLink}
  grid-column: span 4;
  grid-row: span 2;

  @media (max-width: 1200px) {
    grid-column: span 2;
  }

  @media (max-width: 600px) {
    grid-column: span 1;
  }
`;

const LargeWrapper = styled(Link)`
  ${cardLink}
  grid-column: span 2;
  grid-row: span 2;

  @media (max-width: 600px) {
    grid-column: span 1;
  }
`;

const BannerWrapper = styled(Link)`
  ${cardLink}
  grid-column: span 4;
  grid-row: span 1;

  @media (max-width: 1200px) {
    grid-column: span 2;
  }

  @media (max-width: 600px) {
    grid-column: span 1;
  }
`;

const MediumWrapper = styled(Link)`
  ${cardLink}
  grid-column: span 2;
  grid-row: span 1;

  @media (max-width: 600px) {
    grid-column: span 1;
  }
`;

const SmallWrapper = styled(Link)`
  ${cardLink}
  grid-column: span 2;
  grid-row: span 1;

  @media (max-width: 1200px) {
    grid-column: span 1;
  }
`;

// ========== NEWS (COMPACT - SIZE RESPONSIVE) ==========
const NewsWrapper = styled(Link)<{ $size: BentoSize }>`
  ${cardLink}
  border-radius: var(--r-md);
  flex-shrink: 0;

  ${(p) => {
    switch (p.$size) {
      case "small":
        return "width: 280px; height: 90px;";
      case "medium":
        return "width: 340px; height: 100px;";
      case "large":
        return "width: 420px; height: 110px;";
      case "banner":
        return "width: 520px; height: 110px;";
      case "featured":
        return "width: 460px; height: 120px;";
      default:
        return "width: 320px; height: 95px;";
    }
  }}

  @media (max-width: 600px) {
    width: 100%;
    height: auto;
    min-height: 80px;
  }
`;

const NewsCard = styled(CardBase)<{ $featured?: boolean }>`
  display: flex;
  flex-direction: row;
  height: 100%;
  border-radius: var(--r-md);

  ${(p) =>
    p.$featured &&
    css`
      background:
        linear-gradient(
          color-mix(in srgb, var(--rose-fill) 10%, transparent),
          color-mix(in srgb, var(--rose-fill) 10%, transparent)
        ),
        var(--surface);
      border-color: color-mix(in srgb, var(--rose) 40%, transparent);
    `}
`;

const NewsImage = styled.div<{ $size: BentoSize }>`
  position: relative;
  flex-shrink: 0;
  overflow: hidden;

  ${(p) => {
    switch (p.$size) {
      case "small":
        return "width: 60px;";
      case "medium":
        return "width: 70px;";
      case "large":
      case "banner":
      case "featured":
        return "width: 90px;";
      default:
        return "width: 70px;";
    }
  }}

  @media (max-width: 600px) {
    width: 60px;
  }
`;

const NewsContent = styled.div<{ $hasImage: boolean }>`
  padding: 8px 12px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  flex: 1;
  min-width: 0;
  overflow: hidden;
`;

const clampLines = (lines: number) => css`
  display: -webkit-box;
  -webkit-line-clamp: ${lines};
  -webkit-box-orient: vertical;
  overflow: hidden;
  text-overflow: ellipsis;
`;

const NewsTitle = styled.h3<{ $size: BentoSize }>`
  margin: 0;
  color: var(--ink);
  line-height: 1.3;
  font-family: var(--font-sans);
  font-weight: 600;
  letter-spacing: -0.005em;
  ${clampLines(2)}

  ${(p) => {
    switch (p.$size) {
      case "large":
        return "font-size: 17px;";
      case "banner":
        return "font-size: 18px;";
      case "featured":
        return "font-size: 20px;";
      case "medium":
        return "font-size: 15px;";
      default:
        return "font-size: 14px;";
    }
  }}
`;

const NewsDesc = styled.p<{ $size: BentoSize }>`
  margin: 4px 0 0;
  font-family: var(--font-sans);
  color: var(--ink-muted);
  line-height: 1.4;
  ${clampLines(2)}

  ${(p) => {
    switch (p.$size) {
      case "medium":
        return "font-size: 13px;";
      case "large":
        return "font-size: 14px;";
      case "banner":
        return "font-size: 15px;";
      case "featured":
        return "font-size: 16px;";
      default:
        return "font-size: 12.5px;";
    }
  }}
`;

const NewsDate = styled.span`
  margin-top: auto;
  padding-top: 4px;
  font-family: var(--font-sans);
  font-size: 12px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  color: var(--ink-faint);
`;

// ========== IMAGE CARDS ==========

/** The plum shade under type laid over a photo */
const ImageShade = styled.div`
  position: absolute;
  inset: 0;
  background: ${IMAGE_SHADE};
  pointer-events: none;
`;

// ========== FEATURED ==========
const FeaturedCard = styled(CardBase)`
  display: flex;
  flex-direction: column;

  @media (max-width: 600px) {
    min-height: 400px;
  }
`;

const FeaturedImage = styled.div`
  position: absolute;
  inset: 0;
  overflow: hidden;
`;

const FeaturedContent = styled.div`
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  padding: 24px 26px;
  z-index: 1;
  color: var(--ink);
`;

const FeaturedLabel = styled.span`
  display: block;
  margin-bottom: 8px;
  font-family: var(--font-sans);
  font-size: 13.5px;
  font-weight: 600;
  letter-spacing: 0.005em;
  text-transform: lowercase;
  color: var(--rose);
`;

const FeaturedDesc = styled.p`
  margin: 0 0 14px;
  max-width: 56ch;
  font-family: var(--font-sans);
  font-size: 16px;
  line-height: 1.5;
  color: var(--ink-muted);
  ${clampLines(2)}
`;

// ========== LARGE ==========
const LargeCard = styled(CardBase)`
  display: flex;
  flex-direction: column;

  @media (max-width: 600px) {
    min-height: 350px;
  }
`;

const LargeImage = styled.div`
  position: relative;
  width: 100%;
  height: 60%;
  flex-shrink: 0;
  overflow: hidden;

  @media (max-width: 600px) {
    height: 180px;
  }
`;

const LargeContent = styled.div`
  padding: 20px 22px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  flex: 1;
`;

// ========== BANNER ==========
const BannerCard = styled(CardBase)`
  display: flex;
  flex-direction: row;

  @media (max-width: 600px) {
    flex-direction: column;
    min-height: 320px;
  }
`;

const BannerImage = styled.div`
  position: relative;
  width: 35%;
  flex-shrink: 0;
  overflow: hidden;

  @media (max-width: 600px) {
    width: 100%;
    height: 160px;
  }
`;

const BannerContent = styled.div`
  padding: 20px 24px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 8px;
  flex: 1;
`;

// ========== MEDIUM ==========
const MediumCard = styled(CardBase)`
  display: flex;
  flex-direction: row;

  @media (max-width: 600px) {
    flex-direction: column;
    min-height: 320px;
  }
`;

const MediumImage = styled.div`
  position: relative;
  width: 35%;
  flex-shrink: 0;
  overflow: hidden;

  @media (max-width: 600px) {
    width: 100%;
    height: 160px;
  }
`;

const MediumContent = styled.div`
  padding: 14px 16px 12px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  flex: 1;
  min-width: 0;
  overflow: hidden;
`;

const MediumMeta = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-top: auto;
  padding-top: 10px;
`;

const MediumMetaRow = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
`;

// ========== SMALL ==========
const SmallCard = styled(CardBase)<{ $isPlaying?: boolean }>`
  position: relative;

  @media (max-width: 600px) {
    min-height: 200px;
  }
`;

const SmallImage = styled.div`
  position: absolute;
  inset: 0;
  overflow: hidden;
`;

const SmallOverlay = styled.div`
  position: absolute;
  inset: 0;
  z-index: 1;
  display: flex;
  align-items: flex-end;
  padding: 14px;
  background: ${IMAGE_SHADE};
  color: var(--ink);
`;

const SmallOverlayContent = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
  width: 100%;
`;

const SmallMeta = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
`;

// ========== SHARED COMPONENTS ==========

type TitleSize = "featured" | "large" | "medium" | "small";

const TITLE_SIZE: Record<TitleSize, string> = {
  featured: "28px",
  large: "24px",
  medium: "20px",
  small: "20px",
};

/* Card title recipe (spec §7.5): Fraunces roman, SOFT 50, weight 560 */
const CardTitle = styled.h3<{ $size: TitleSize }>`
  margin: 0 0 8px;
  font-family: var(--font-serif-display);
  font-variation-settings: "SOFT" 50;
  font-size: ${(p) => TITLE_SIZE[p.$size]};
  font-weight: 560;
  letter-spacing: -0.015em;
  line-height: 1.15;
  color: var(--ink);
  text-wrap: balance;

  ${(p) =>
    p.$size === "small" &&
    css`
      margin: 0;
      text-shadow: 0 2px 6px rgba(20, 11, 23, 0.5);
      ${clampLines(3)}
    `}

  ${(p) =>
    p.$size === "featured" &&
    css`
      margin-bottom: 10px;
      text-shadow: 0 2px 8px rgba(20, 11, 23, 0.4);
    `}

  @media (max-width: 600px) {
    font-size: ${(p) => (p.$size === "featured" ? "24px" : TITLE_SIZE[p.$size])};
  }
`;

const CardDesc = styled.p<{ $clamp?: number; $small?: boolean }>`
  margin: 0;
  font-family: var(--font-sans);
  font-size: ${(props) => (props.$small ? "13.5px" : "15px")};
  color: var(--ink-muted);
  line-height: 1.45;
  ${(props) => clampLines(props.$clamp || 2)}
`;

const CardMeta = styled.div`
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px 10px;
  margin-top: auto;
  padding-top: 12px;
`;

const ReadTime = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-family: var(--font-sans);
  font-size: 13.5px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  color: var(--ink-faint);
  white-space: nowrap;

  svg {
    width: 11px;
    height: 11px;
  }
`;

const PlayButton = styled.div<{ $large?: boolean; $small?: boolean }>`
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: ${(props) => (props.$large ? "70px" : props.$small ? "40px" : "50px")};
  height: ${(props) => (props.$large ? "70px" : props.$small ? "40px" : "50px")};
  background: ${PHOTO_CONTROL_BG};
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--ink);
  z-index: 2;
  transition:
    transform var(--dur-hover) var(--ease-silk),
    background-color var(--dur-micro) var(--ease-silk),
    color var(--dur-micro) var(--ease-silk);

  svg {
    width: ${(props) => (props.$large ? "26px" : props.$small ? "14px" : "18px")};
    height: ${(props) => (props.$large ? "26px" : props.$small ? "14px" : "18px")};
  }

  ${CardBase}:hover & {
    background: var(--rose-fill);
    color: var(--on-candy);
    transform: translate(-50%, -50%) scale(1.1);
  }

  @media (prefers-reduced-motion: reduce) {
    ${CardBase}:hover & {
      transform: translate(-50%, -50%);
    }
  }
`;

// ========== DIFFICULTY + TOPIC PILLS ==========

/* Pastel pills (spec §7.5). Intermediate and advanced are the lilac and rose
   tokens exactly; beginner's mint has no token, so it is set here per mode. */
const DIFFICULTY_TONE: Record<string, string> = {
  beginner: "var(--pill-mint)",
  intermediate: "var(--lilac)",
  advanced: "var(--rose)",
};

const pill = css`
  display: inline-flex;
  align-items: center;
  height: 20px;
  padding: 0 8px;
  border-radius: var(--r-pill);
  font-family: var(--font-sans);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.005em;
  line-height: 1;
  text-transform: lowercase;
  white-space: nowrap;
`;

const DifficultyBadge = styled.span<{ $difficulty: string }>`
  ${pill}
  --pill-mint: #9fe3c7;
  color: ${(p) => DIFFICULTY_TONE[p.$difficulty] ?? "var(--ink-muted)"};
  background: color-mix(in srgb, currentColor 14%, transparent);

  [data-theme="light"] & {
    --pill-mint: #1e6b52;
  }

  /* pills laid over a photo always use the dark palette */
  [data-theme="light"] [data-theme="dark"] & {
    --pill-mint: #9fe3c7;
  }
`;

const TopicPill = styled.span`
  ${pill}
  color: var(--ink-muted);
  background: color-mix(in srgb, var(--ink) 7%, transparent);
  box-shadow: inset 0 0 0 1px var(--hairline);
`;

// ========== LEGEND BADGE ==========
const TierBadgeWrapper = styled.div<{ $small?: boolean }>`
  position: absolute;
  top: ${(props) => (props.$small ? "8px" : "12px")};
  right: ${(props) => (props.$small ? "8px" : "12px")};
  z-index: 10;
`;

function TierBadge({ tier, small }: { tier: "tier1" | "tier2"; small?: boolean }) {
  return (
    <TierBadgeWrapper $small={small}>
      <SupporterBadge
        type={tier === "tier2" ? BadgeType.SUPER_LEGEND_2 : BadgeType.SUPER_LEGEND}
        size={small ? "small" : "medium"}
        showLabel
      />
    </TierBadgeWrapper>
  );
}

// ========== OPINION CARD ==========

const OpinionWrapper = styled(Link)<{ $size: BentoSize }>`
  ${cardLink}
  grid-column: span 2;
  grid-row: span 1;

  @media (max-width: 600px) {
    grid-column: span 1;
  }
`;

/** A purely typographic card: no image, the headline carries it */
const OpinionCard = styled(CardBase)`
  display: flex;
  flex-direction: column;
  padding: 24px 26px;
`;

const OpinionBadge = styled.span`
  align-self: flex-start;
  margin-bottom: 10px;
  font-family: var(--font-hand);
  font-variation-settings: var(--hand-axes);
  font-size: 15px;
  font-weight: 450;
  line-height: 1.2;
  color: var(--rose);
  rotate: -3deg;
  transform-origin: left bottom;
`;

const OpinionCardTitle = styled.h3<{ $size: BentoSize }>`
  margin: 0 0 8px;
  font-family: var(--font-serif-display);
  font-style: italic;
  font-variation-settings: var(--fr-sub);
  font-weight: 480;
  color: var(--ink);
  line-height: 1.15;
  letter-spacing: -0.012em;
  font-size: ${(p) =>
    p.$size === "large" || p.$size === "banner" || p.$size === "featured" ? "26px" : "22px"};

  @media (max-width: 600px) {
    font-size: 20px;
  }
`;

const OpinionCardDesc = styled.p`
  margin: 0;
  font-family: var(--font-sans);
  color: var(--ink-muted);
  font-size: 14px;
  line-height: 1.5;
  flex: 1;
  ${clampLines(2)}
`;

const OpinionCardDate = styled.span`
  margin-top: 12px;
  font-family: var(--font-sans);
  font-size: 13.5px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  color: var(--ink-faint);
`;

export default BentoCard;
