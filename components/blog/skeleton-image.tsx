import Image, { type ImageProps } from "next/image";
import { useState } from "react";
import styled, { keyframes } from "styled-components";

export function SkeletonImage({ ...props }: ImageProps) {
  const [isLoaded, setIsLoaded] = useState(false);
  // A source that never arrives (e.g. the thumbnail of a video that has since
  // gone private) leaves a quiet tinted tile instead of broken-image alt text
  const [failed, setFailed] = useState(false);

  return (
    <PostImageContainer className={isLoaded ? "loaded" : ""} data-loaded={isLoaded}>
      <SkeletonContainer className={isLoaded ? "" : failed ? "skeleton failed" : "skeleton"}>
        {!failed && (
          <PostImage
            /* must be one of next.config's images.qualities, or the optimizer 400s */
            quality={75}
            {...props}
            onLoad={() => setIsLoaded(true)}
            onError={() => setFailed(true)}
          />
        )}
      </SkeletonContainer>
    </PostImageContainer>
  );
}

const shimmer = keyframes`
  from {
    transform: translateX(-100%);
  }
  to {
    transform: translateX(100%);
  }
`;

/* Tokens only, so the placeholder and its sweep are right in both modes
   before hydration (the SSR'd theme object is always the dark one) */
const SkeletonContainer = styled.div`
  position: relative;
  overflow: hidden;
  width: 100%;
  height: 100%;

  &.skeleton {
    border-radius: var(--r-md);
    background: var(--theme-image-loading);

    &::before {
      position: absolute;
      content: "";
      inset: 0;
      background-image: linear-gradient(
        90deg,
        transparent 0,
        color-mix(in srgb, var(--ink) 6%, transparent) 20%,
        color-mix(in srgb, var(--ink) 12%, transparent) 60%,
        transparent
      );
      animation: ${shimmer} 3s var(--ease-sway) infinite;
    }
  }

  &.failed {
    background: linear-gradient(
      135deg,
      color-mix(in srgb, var(--lilac) 16%, var(--theme-image-loading)),
      color-mix(in srgb, var(--rose-fill) 14%, var(--theme-image-loading))
    );

    &::before {
      animation: none;
      opacity: 0;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    &.skeleton::before {
      animation: none;
    }
  }

  @media (max-width: 460px) {
    &.skeleton {
      border-radius: var(--r-sm);
      border-end-end-radius: 0px;
      border-end-start-radius: 0px;
    }

    > div {
      display: contents !important;
    }
  }
`;

const PostImageContainer = styled.div`
  position: relative;
  width: 100%;
  height: 100%;
  transition: opacity 200ms var(--ease-silk);
  opacity: 1;

  &:not(.loaded) {
    opacity: 0.95;
  }

  &.loaded {
    opacity: 1;
  }
`;

const PostImage = styled(Image)`
  border-radius: var(--r-md);
  border: 0.1px solid var(--theme-image-shadow);
  box-shadow: 0px 0px 8px 1px var(--theme-image-shadow);

  @media (max-width: 460px) {
    border-radius: var(--r-sm);
    border-end-end-radius: 0px;
    border-end-start-radius: 0px;
  }
`;
