import { type MotionStyle, m } from "framer-motion";
import type { PropsWithChildren } from "react";
import styled from "styled-components";

// Base opacity values at 100% intensity
const GRADIENT_BASE = {
  start: 1, // rose-tinted plum
  middle: 0.88, // dusk lilac-plum
  end: 0.96, // page plum
};

/*
 * With a cover photo, the band is a photo with a tinted overlay and light text
 * in both modes, so it is a dark token subtree (data-theme="dark") on an
 * opaque plum base: everything inside, including the reactions and labels,
 * reads light-on-plum. Without one there is nothing to protect, so the band
 * follows the page theme and lets the veil show through its tint.
 */
const PostHeroImgContainer = styled(m.div)<{ $img?: string; $intensity: number }>`
  display: flex;
  position: relative;
  min-height: 320px;
  width: 100vw;
  margin-left: calc(50% - 50vw);
  margin-right: calc(50% - 50vw);

  margin-top: 1rem;
  margin-bottom: 12px;

  align-items: center;
  justify-content: flex-start;
  color: var(--ink);
  background-color: ${(props) => (props.$img ? "var(--bg)" : "transparent")};

  object-fit: contain;
  background-image: radial-gradient(
      ellipse at 30% 30%,
      color-mix(in srgb, var(--bg-deep) 60%, transparent) 0%,
      transparent 70%
    ),
    linear-gradient(
      249deg,
      color-mix(
          in srgb,
          color-mix(in srgb, var(--rose-fill) 42%, var(--bg))
            ${(props) => GRADIENT_BASE.start * props.$intensity * 100}%,
          transparent
        )
        0%,
      color-mix(
          in srgb,
          color-mix(in srgb, var(--lilac) 14%, var(--bg))
            ${(props) => GRADIENT_BASE.middle * props.$intensity * 100}%,
          transparent
        )
        50%,
      color-mix(in srgb, var(--bg) ${(props) => GRADIENT_BASE.end * props.$intensity * 100}%, transparent)
        98%
    )${(props) => (props.$img ? `, url("${props.$img}")` : "")};
  background-size: cover;
  background-position: center;

  padding-top: 48px;
  padding-bottom: 24px;

  @media (max-width: 675px) {
    border-radius: 0px;
    min-height: 260px;
  }

  @media (min-width: 676px) {
    min-height: 360px;
  }

  @media (min-width: 1024px) {
    min-height: 400px;
  }
`;

const CoverAuthorContainer = styled.div`
  position: absolute;
  font-size: 10px;
  background: color-mix(in srgb, var(--bg) 60%, transparent);
  bottom: 0;
  right: 0;
  font-family: var(--font-sans);
  padding: 0.4em 0.6em;
  border-top-left-radius: 6px;
`;

const CoverAuthor = styled.a`
  color: var(--ink-muted);
  text-decoration: underline;
  text-underline-offset: 2px;

  &:hover {
    color: var(--ink);
  }
`;

type PostHeroImgProps = {
  src: string;
  coverAuthor?: string;
  coverAuthorUrl?: string;
  gradientIntensity?: number; // 0-100, defaults to 100
  style?: MotionStyle;
};
export function PostHeroImg(props: PropsWithChildren<PostHeroImgProps>) {
  // Convert 0-100 to 0-1, default to 100% intensity
  const intensity = (props.gradientIntensity ?? 100) / 100;

  return (
    <PostHeroImgContainer
      data-theme={props.src ? "dark" : undefined}
      $img={props.src || undefined}
      $intensity={intensity}
      style={props.style}
    >
      {props.children}
      {props.coverAuthor && (
        <CoverAuthorContainer>
          <CoverAuthor href={props.coverAuthorUrl}>Cover image by {props.coverAuthor}</CoverAuthor>
        </CoverAuthorContainer>
      )}
    </PostHeroImgContainer>
  );
}
