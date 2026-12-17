"use client";

import { faClock } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useEffect, useRef, useState } from "react";
import styled from "styled-components";

/**
 * The pieces every post card shares for its media and its time, so the
 * signed-out bento (BentoCard) and the signed-in feed (HomeFeed) cannot drift:
 * one video thumbnail with one fallback poster, one play disc, and one way of
 * writing a length of time.
 */

/** "15 min" under an hour, "2h 53m" over it. Null when there is no length. */
export function formatMinutes(mins: number | null | undefined): string | null {
  if (!mins || mins < 1) return null;
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m ? `${h}h ${m}m` : `${h}h`;
}

/** An article's reading time: the clock and the length, in the meta row. */
export function ReadTime({ mins }: { mins: number | null | undefined }) {
  const text = formatMinutes(mins);
  if (!text) return null;
  return (
    <ReadTimeText>
      <FontAwesomeIcon icon={faClock} size="xs" /> {text}
    </ReadTimeText>
  );
}

const ReadTimeText = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-family: var(--font-sans);
  font-size: 13.5px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  color: var(--ink-faint);
  white-space: nowrap;

  /* sized here: FontAwesome's own CSS only arrives after hydration in the App Router */
  svg {
    width: 11px;
    height: 11px;
  }
`;

/**
 * A video's running time, as a chip on its thumbnail (where a player puts
 * it). Videos never repeat it in the meta row. Hidden for a missing or
 * placeholder (1 minute or less) length.
 */
export function VideoDuration({
  mins,
  corner = "bottom-right",
}: {
  mins: number | null | undefined;
  /** "top-left" for cards whose text overlays the bottom of the image */
  corner?: "bottom-right" | "top-left";
}) {
  if (!mins || mins <= 1) return null;
  return <DurationChip $corner={corner}>{formatMinutes(mins)}</DurationChip>;
}

const DurationChip = styled.span<{ $corner: "bottom-right" | "top-left" }>`
  position: absolute;
  ${(p) => (p.$corner === "top-left" ? "top: 10px; left: 10px;" : "right: 10px; bottom: 10px;")}
  z-index: 3;
  padding: 3px 7px;
  border-radius: 7px;
  background: rgba(10, 4, 12, 0.78);
  font-family: var(--font-mono);
  font-size: 11.5px;
  font-weight: 500;
  line-height: 1.2;
  letter-spacing: 0.01em;
  color: #fff;
  pointer-events: none;
`;

/**
 * A video's real thumbnail, filling its (positioned) parent. YouTube only has
 * `maxresdefault` for some uploads and answers the rest with a 120px grey
 * placeholder served as a success, so this steps down to a size that exists
 * for every public video, then to the post's own cover image. A private or
 * removed video has none of them: it gets a quiet branded poster instead.
 */
export function VideoThumb({
  youtubeId,
  coverImage,
  eager = false,
}: {
  youtubeId?: string | null;
  coverImage?: string | null;
  eager?: boolean;
}) {
  const sources = [
    ...(youtubeId
      ? [
          `https://i.ytimg.com/vi/${youtubeId}/maxresdefault.jpg`,
          `https://i.ytimg.com/vi/${youtubeId}/mqdefault.jpg`,
        ]
      : []),
    ...(coverImage ? [coverImage] : []),
  ];
  const [index, setIndex] = useState(0);
  const src = sources[index];
  const next = () => setIndex((i) => i + 1);
  const imgRef = useRef<HTMLImageElement>(null);

  // A server-rendered image can finish (or fail) before React hydrates, and
  // then onLoad/onError never fire: check what the element already holds.
  // biome-ignore lint/correctness/useExhaustiveDependencies: re-check for each source tried
  useEffect(() => {
    const img = imgRef.current;
    if (img?.complete && img.naturalWidth <= 120) setIndex((i) => i + 1);
  }, [src]);

  return (
    <>
      {src ? (
        // biome-ignore lint/performance/noImgElement: needs onError/onLoad fallbacks across remote sizes
        <ThumbImage
          ref={imgRef}
          key={src}
          src={src}
          alt=""
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          onError={next}
          onLoad={(e) => {
            if (e.currentTarget.naturalWidth <= 120) next();
          }}
        />
      ) : (
        <Poster>
          {/* biome-ignore lint/performance/noImgElement: static brand SVG */}
          <img src="/brand/skull-mark.svg" alt="" />
        </Poster>
      )}
      <VideoScrim />
    </>
  );
}

const ThumbImage = styled.img`
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  background: #0d070f;
`;

const Poster = styled.div`
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  background:
    radial-gradient(90% 120% at 20% 0%, rgba(245, 163, 199, 0.34) 0%, transparent 60%),
    radial-gradient(90% 120% at 100% 100%, rgba(201, 177, 255, 0.3) 0%, transparent 60%),
    #2a1630;

  img {
    width: 34%;
    max-width: 120px;
    /* the mark is a watermark here: it must not pick up a card's hover zoom */
    transform: none !important;
    scale: 1 !important;
    opacity: 0.22;
  }
`;

/* Darkens the corners where the chips sit; the frame itself stays clear */
const VideoScrim = styled.div`
  position: absolute;
  inset: 0;
  background:
    radial-gradient(120% 90% at 50% 50%, transparent 55%, rgba(10, 4, 12, 0.38) 100%),
    linear-gradient(to top, rgba(10, 4, 12, 0.5) 0%, transparent 34%);
  pointer-events: none;
`;

const DISC = { sm: 40, md: 52, lg: 70 } as const;
const GLYPH = { sm: 13, md: 17, lg: 24 } as const;

/**
 * The play control over a video thumbnail: a frosted disc that fills with
 * candy pink when the card (its link) is hovered or focused.
 */
export const PlayDisc = styled.div<{ $size?: keyof typeof DISC }>`
  position: absolute;
  top: 50%;
  left: 50%;
  translate: -50% -50%;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: center;
  width: ${(p) => DISC[p.$size ?? "md"]}px;
  height: ${(p) => DISC[p.$size ?? "md"]}px;
  /* the triangle's visual centre sits right of its box centre */
  padding-left: ${(p) => (p.$size === "lg" ? 5 : 3)}px;
  border-radius: 50%;
  background: rgba(20, 10, 24, 0.42);
  border: 1px solid rgba(255, 255, 255, 0.38);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.28),
    0 8px 24px -8px rgba(6, 2, 8, 0.7);
  backdrop-filter: blur(10px) saturate(1.4);
  -webkit-backdrop-filter: blur(10px) saturate(1.4);
  color: #fff;
  pointer-events: none;
  transition:
    scale var(--dur-hover) var(--ease-petal),
    background-color var(--dur-hover) var(--ease-silk),
    color var(--dur-hover) var(--ease-silk),
    border-color var(--dur-hover) var(--ease-silk);

  svg {
    width: ${(p) => GLYPH[p.$size ?? "md"]}px;
    height: ${(p) => GLYPH[p.$size ?? "md"]}px;
  }

  a:focus-visible & {
    scale: 1.1;
    background: #fcc8e0;
    border-color: rgba(255, 255, 255, 0.8);
    color: var(--on-candy);
  }

  @media (hover: hover) {
    a:hover & {
      scale: 1.1;
      background: #fcc8e0;
      border-color: rgba(255, 255, 255, 0.8);
      color: var(--on-candy);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;

    a:hover &,
    a:focus-visible & {
      scale: 1;
    }
  }
`;
