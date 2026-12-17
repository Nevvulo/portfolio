import { faPlay } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Link from "next/link";
import styled from "styled-components";
import { BadgeType } from "../../constants/badges";
import { SupporterBadge } from "../badges/supporter-badge";
import { Label } from "../blog/labels";
import { SkeletonImage } from "../blog/skeleton-image";
import type { BentoCardProps } from "../learn/BentoCard";
import { PlayDisc, ReadTime, VideoDuration, VideoThumb } from "../learn/card-media";

interface HomeFeedProps {
  posts: BentoCardProps[];
}

export function HomeFeed({ posts }: HomeFeedProps) {
  if (posts.length === 0) {
    return (
      <EmptyState>
        <EmptyTitle>No posts yet</EmptyTitle>
        <EmptyDescription>Check back soon for new content!</EmptyDescription>
      </EmptyState>
    );
  }

  return (
    <FeedGrid>
      {posts.map((post) => (
        <HomeFeedCard key={post.id} post={post} />
      ))}
    </FeedGrid>
  );
}

function HomeFeedCard({ post }: { post: BentoCardProps }) {
  const {
    slug,
    title,
    description,
    coverImage,
    contentType,
    youtubeId,
    labels,
    readTimeMins,
    visibility,
  } = post;
  const isVideo = contentType === "video";
  const isTierLocked = visibility === "tier1" || visibility === "tier2";

  return (
    <CardLink href={`/learn/${slug}`} prefetch={false}>
      <Card>
        {isTierLocked && (
          <TierBadgeWrapper>
            <SupporterBadge
              type={visibility === "tier2" ? BadgeType.SUPER_LEGEND_2 : BadgeType.SUPER_LEGEND}
              size="small"
              showLabel
            />
          </TierBadgeWrapper>
        )}
        <ImageContainer>
          {isVideo ? (
            <>
              <VideoThumb youtubeId={youtubeId} coverImage={coverImage} />
              <PlayDisc aria-hidden="true">
                <FontAwesomeIcon icon={faPlay} />
              </PlayDisc>
              <VideoDuration mins={readTimeMins} />
            </>
          ) : (
            <>
              {coverImage && (
                <SkeletonImage alt={title} fill style={{ objectFit: "cover" }} src={coverImage} />
              )}
              <ImageOverlay />
            </>
          )}
        </ImageContainer>
        <CardContent>
          <CardTitle>{title}</CardTitle>
          <CardDesc>{description}</CardDesc>
          <CardMeta>
            {labels[0] && <Label>{labels[0].replace(/-/g, " ")}</Label>}
            {!isVideo && <ReadTime mins={readTimeMins} />}
          </CardMeta>
        </CardContent>
      </Card>
    </CardLink>
  );
}

const FeedGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;

  @media (max-width: 900px) {
    grid-template-columns: repeat(2, 1fr);
    gap: 14px;
  }

  @media (max-width: 600px) {
    grid-template-columns: 1fr;
    gap: 16px;
  }
`;

const CardLink = styled(Link)`
  text-decoration: none;
  display: block;
`;

const Card = styled.div`
  position: relative;
  height: 100%;
  background: var(--surface);
  border: 1px solid var(--surface-border);
  border-radius: var(--r-lg);
  box-shadow: var(--surface-shadow);
  overflow: hidden;
  transition:
    transform var(--dur-micro) var(--ease-silk),
    border-color var(--dur-micro) var(--ease-silk);

  @media (hover: hover) {
    &:hover {
      border-color: color-mix(in srgb, var(--rose) 45%, transparent);
      transform: translateY(-2px);
    }
  }
`;

const ImageContainer = styled.div`
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 9;

  /* SkeletonImage rounds itself for standalone use; here the card clips the
     top corners, so the image must run square into the card body */
  & > div[class*="PostImageContainer"],
  & img {
    border-radius: 0 !important;
  }

  & > img {
    transition: scale var(--dur-petal) var(--ease-silk);
  }

  @media (hover: hover) {
    ${Card}:hover & > img {
      scale: 1.04;
    }
  }
`;

const ImageOverlay = styled.div`
  position: absolute;
  inset: 0;
  background: linear-gradient(to bottom, transparent 50%, rgba(0, 0, 0, 0.3) 100%);
`;

const CardContent = styled.div`
  padding: 14px 16px 16px;
  display: flex;
  flex-direction: column;
  gap: 6px;
`;

const CardTitle = styled.h3`
  margin: 0;
  font-family: var(--font-serif-display);
  font-variation-settings: "SOFT" 50;
  font-size: 19px;
  font-weight: 560;
  letter-spacing: -0.015em;
  color: var(--ink);
  line-height: 1.2;
  text-wrap: balance;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
`;

const CardDesc = styled.p`
  margin: 0;
  font-size: 13px;
  color: ${(props) => props.theme.postDescriptionText};
  line-height: 1.5;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
`;

const CardMeta = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 6px;
`;

const TierBadgeWrapper = styled.div`
  position: absolute;
  top: 10px;
  right: 10px;
  z-index: 10;
`;

const EmptyState = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 48px;
  text-align: center;
`;

const EmptyTitle = styled.h2`
  margin: 0 0 8px;
  font-size: 20px;
  color: ${(props) => props.theme.contrast};
  font-family: var(--font-sans);
`;

const EmptyDescription = styled.p`
  margin: 0;
  font-size: 14px;
  color: ${(props) => props.theme.textColor};
`;

export function HomeFeedSkeleton() {
  return (
    <FeedGrid>
      {[...Array(6)].map((_, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: fixed-length skeleton grid
        <SkeletonCard key={i} />
      ))}
    </FeedGrid>
  );
}

const SkeletonCard = styled.div`
  background: var(--surface);
  border: 1px solid var(--surface-border);
  border-radius: var(--r-lg);
  overflow: hidden;

  &::before {
    content: "";
    display: block;
    width: 100%;
    aspect-ratio: 16 / 9;
    background: var(--glass-fill);
  }

  &::after {
    content: "";
    display: block;
    height: 80px;
    margin: 14px 16px 16px;
    background: var(--glass-fill);
    border-radius: var(--r-xs);
  }

  animation: pulse 1.5s ease-in-out infinite;

  @keyframes pulse {
    0%, 100% { opacity: 0.6; }
    50% { opacity: 1; }
  }
`;
