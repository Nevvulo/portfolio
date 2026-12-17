import { faClock } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Link from "next/link";
import styled, { css } from "styled-components";
import type { SearchResult } from "../../hooks/useBlogSearch";
import { Label, Labels } from "../blog/labels";
import { SkeletonImage } from "../blog/skeleton-image";
import { formatMinutes } from "./card-media";
import { usePostIntentPrefetch } from "./usePostIntentPrefetch";

type Difficulty = "beginner" | "intermediate" | "advanced";

function toDifficulty(difficulty: string | undefined): Difficulty | null {
  const level = difficulty?.toLowerCase();
  return level === "beginner" || level === "intermediate" || level === "advanced" ? level : null;
}

interface SearchResultCardProps {
  result: SearchResult;
  prioritizeImage?: boolean;
}

/** A search hit: an image-led clickable object, so it uses the card recipe (spec §7.5) */
export function SearchResultCard({ result, prioritizeImage }: SearchResultCardProps) {
  const difficulty = toDifficulty(result.difficulty);
  const prefetchOnIntent = usePostIntentPrefetch()(`/learn/${result.slug}`);

  return (
    <CardLink href={`/learn/${result.slug}`} prefetch={false} {...prefetchOnIntent}>
      <Card>
        <Content>
          <CardTitle>{result.title}</CardTitle>
          <Description>{result.description}</Description>
          {result.labels?.length > 0 && (
            <Labels>
              {result.labels.slice(0, 3).map((label) => (
                <Label key={label}>{label.replace(/-/g, " ")}</Label>
              ))}
            </Labels>
          )}
          <MetaRow>
            {result.readTimeMins > 0 && (
              <ReadTime>
                <FontAwesomeIcon icon={faClock} aria-hidden />
                <span>{formatMinutes(result.readTimeMins)}</span>
              </ReadTime>
            )}
            {difficulty && <DifficultyPill $level={difficulty}>{difficulty}</DifficultyPill>}
          </MetaRow>
        </Content>
        {result.coverImage && (
          <ImageWrapper>
            <SkeletonImage
              alt={result.title}
              fill
              style={{ objectFit: "cover" }}
              src={result.coverImage}
              priority={prioritizeImage}
            />
          </ImageWrapper>
        )}
      </Card>
    </CardLink>
  );
}

const CardLink = styled(Link)`
  display: block;
  text-decoration: none;
  border-radius: var(--r-lg);
`;

const Card = styled.div`
  position: relative;
  display: flex;
  flex-direction: row;
  min-height: 140px;
  overflow: hidden;
  border-radius: var(--r-lg);
  background: var(--surface);
  border: 1px solid var(--surface-border);
  box-shadow: var(--surface-shadow);
  cursor: pointer;
  transition: transform 420ms var(--ease-silk);

  /* highlight border, faded in on hover (never animate the border itself) */
  &::after {
    content: "";
    position: absolute;
    inset: 0;
    border-radius: inherit;
    border: 1px solid color-mix(in srgb, var(--rose) 45%, transparent);
    opacity: 0;
    transition: opacity var(--dur-hover) var(--ease-silk);
    pointer-events: none;
  }

  @media (hover: hover) {
    ${CardLink}:hover & {
      transform: translateY(-4px);
    }

    ${CardLink}:hover &::after {
      opacity: 1;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    ${CardLink}:hover & {
      transform: none;
    }
  }

  @media (max-width: 600px) {
    flex-direction: column-reverse;
    min-height: auto;
  }
`;

const Content = styled.div`
  flex: 1;
  padding: 18px 22px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
`;

const CardTitle = styled.h3`
  margin: 0;
  font-family: var(--font-serif-display);
  font-variation-settings: "SOFT" 50;
  font-size: clamp(20px, 1vw + 16px, 24px);
  font-weight: 560;
  letter-spacing: -0.01em;
  line-height: 1.2;
  color: var(--ink);
  text-wrap: balance;
`;

const Description = styled.p`
  margin: 0;
  font-size: 14.5px;
  font-family: var(--font-sans);
  color: var(--ink-muted);
  line-height: 1.5;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
`;

const MetaRow = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: auto;
  padding-top: 8px;
`;

const ReadTime = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13.5px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  font-family: var(--font-sans);
  color: var(--ink-faint);
`;

/* Bento difficulty pills (spec §7.5): pastel text on a 14% wash; deeper text in light mode */
const PILL_TONES: Record<Difficulty, { dark: string; light: string; wash: string }> = {
  beginner: { dark: "#9fe3c7", light: "#1e6b52", wash: "rgba(159, 227, 199, 0.14)" },
  intermediate: { dark: "#c9b1ff", light: "#6f45c9", wash: "rgba(201, 177, 255, 0.14)" },
  advanced: { dark: "#f5a3c7", light: "#a82a62", wash: "rgba(245, 163, 199, 0.14)" },
};

const DifficultyPill = styled.span<{ $level: Difficulty }>`
  display: inline-flex;
  align-items: center;
  height: 22px;
  padding: 0 10px;
  border-radius: var(--r-pill);
  font-family: var(--font-sans);
  font-size: 11px;
  font-weight: 600;
  line-height: 1;
  text-transform: lowercase;

  ${(p) => css`
    color: ${PILL_TONES[p.$level].dark};
    background: ${PILL_TONES[p.$level].wash};

    [data-theme="light"] & {
      color: ${PILL_TONES[p.$level].light};
    }
  `}
`;

const ImageWrapper = styled.div`
  position: relative;
  width: 200px;
  flex-shrink: 0;
  overflow: hidden;

  img {
    transition: transform 600ms var(--ease-silk);
  }

  @media (hover: hover) {
    ${CardLink}:hover & img {
      transform: scale(1.03);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    ${CardLink}:hover & img {
      transform: none;
    }
  }

  @media (max-width: 600px) {
    width: 100%;
    height: 160px;
  }
`;

export default SearchResultCard;
