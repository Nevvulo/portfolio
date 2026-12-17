import Image from "next/image";
import Link from "next/link";
import styled from "styled-components";
import { FadeUp, FadeUpGroup } from "@/components/motion/FadeUp";
import { STAGGER } from "@/constants/motion";
import { BRAND_AVATAR } from "@/lib/brand";
import type { BentoCardProps } from "./BentoCard";
import { usePostIntentPrefetch } from "./usePostIntentPrefetch";

interface NewsBubblesProps {
  posts: BentoCardProps[];
  /**
   * ms before the bubbles reveal (one stagger step apart, then the avatar),
   * e.g. to slot in after a page entrance. They still wait to scroll in, so
   * a thread below the fold is never played out of sight.
   */
  revealDelay?: number;
}

export function NewsBubbles({ posts, revealDelay }: NewsBubblesProps) {
  const prefetchOnIntent = usePostIntentPrefetch();
  if (posts.length === 0) return null;

  const baseDelay = revealDelay ?? 0;
  const avatarDelay = baseDelay + Math.min(posts.length, STAGGER.maxSteps) * STAGGER.block;

  return (
    <BubblesContainer>
      <BubbleStack baseDelay={baseDelay} size="sm">
        {posts.map((post, index) => {
          const isFirst = index === 0;
          const isLast = index === posts.length - 1;
          const newsDate = post.publishedAt ? new Date(post.publishedAt) : null;

          return (
            <BubbleLink
              key={post.id}
              href={`/learn/${post.slug}`}
              prefetch={false}
              {...prefetchOnIntent(`/learn/${post.slug}`)}
            >
              <MessageBubble $isFirst={isFirst} $isLast={isLast} $isOnly={posts.length === 1}>
                <BubbleTitle>{post.title}</BubbleTitle>
                <BubbleDescription>{post.description}</BubbleDescription>
                {newsDate && (
                  <BubbleDate>
                    {newsDate.toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </BubbleDate>
                )}
              </MessageBubble>
            </BubbleLink>
          );
        })}
      </BubbleStack>
      <AvatarContainer size="sm" delay={avatarDelay} blur={false}>
        <Avatar src={BRAND_AVATAR} alt="Nevulo" width={36} height={36} />
      </AvatarContainer>
    </BubblesContainer>
  );
}

const BubblesContainer = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 6px;
  width: 100%;
  padding-right: 48px; /* Space for avatar to sit beside */
  position: relative;
`;

const BubbleStack = styled(FadeUpGroup)`
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 4px;
  width: 100%;
`;

const BubbleLink = styled(Link)`
  text-decoration: none;
  display: block;
  max-width: 400px;
  width: 100%;
  border-radius: var(--r-md);

  @media (max-width: 600px) {
    max-width: 100%;
  }
`;

const MessageBubble = styled.div<{ $isFirst: boolean; $isLast: boolean; $isOnly: boolean }>`
  background: color-mix(in srgb, var(--rose-fill) 11%, transparent);
  border: 1px solid color-mix(in srgb, var(--rose) 24%, transparent);
  padding: 12px 16px 11px;
  text-align: left;
  cursor: pointer;
  transition:
    transform var(--dur-hover) var(--ease-silk),
    border-color var(--dur-micro) var(--ease-silk),
    background-color var(--dur-micro) var(--ease-silk);

  /* Chat-tail radius by position in the stack (the tail points at the avatar) */
  border-radius: ${(p) => {
    if (p.$isOnly || p.$isFirst) return "var(--r-md) var(--r-md) 4px var(--r-md)";
    if (p.$isLast) return "var(--r-md) 4px 4px var(--r-md)";
    return "var(--r-md) 4px 4px var(--r-md)";
  }};

  @media (hover: hover) {
    ${BubbleLink}:hover & {
      background: color-mix(in srgb, var(--rose-fill) 17%, transparent);
      border-color: color-mix(in srgb, var(--rose) 45%, transparent);
      transform: translateX(-4px);
    }
  }

  ${BubbleLink}:active & {
    transform: translateX(-4px) scale(0.99);
    transition-duration: var(--dur-press);
  }

  @media (prefers-reduced-motion: reduce) {
    transition: border-color var(--dur-micro) linear, background-color var(--dur-micro) linear;

    ${BubbleLink}:hover &,
    ${BubbleLink}:active & {
      transform: none;
    }
  }
`;

const BubbleTitle = styled.h3`
  margin: 0;
  font-family: var(--font-sans);
  font-size: 15.5px;
  font-weight: 600;
  letter-spacing: -0.005em;
  line-height: 1.3;
  color: var(--ink);
`;

const BubbleDescription = styled.p`
  margin: 4px 0 0;
  font-family: var(--font-sans);
  font-size: 14px;
  line-height: 1.45;
  color: var(--ink-muted);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
`;

const BubbleDate = styled.span`
  display: block;
  margin-top: 6px;
  font-family: var(--font-sans);
  font-size: 13.5px;
  font-weight: 500;
  letter-spacing: 0.005em;
  font-variant-numeric: tabular-nums;
  color: var(--ink-faint);
`;

const AvatarContainer = styled(FadeUp)`
  position: absolute;
  bottom: 0;
  right: 0;
  line-height: 0;
`;

const Avatar = styled(Image)`
  border-radius: 50%;
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--rose) 40%, transparent);
`;

export default NewsBubbles;
