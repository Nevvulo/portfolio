"use client";

import { faDiscord } from "@fortawesome/free-brands-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import type { CSSProperties, RefObject } from "react";
import styled, { css, keyframes } from "styled-components";
import { SkullMark } from "@/components/brand/SkullMark";
import { StaticAnnotation } from "@/components/decor/Annotation";
import { Heart } from "@/components/decor/Heart";
import { Sparkle } from "@/components/decor/Sparkle";
import { RotatingRole } from "@/components/home/rotating-role";
import { Button } from "@/components/ui/Button";
import { ROUTES } from "@/constants/routes";
import Socials from "@/constants/socials";

/** Everything the intro (app/HomePage.tsx) measures or animates in the hero */
export interface HeroRefs {
  /** The measured skull box (size unchanged from the old <Image>) */
  logo: RefObject<HTMLDivElement>;
  /** The wordmark heading; its font size drives the pill measurements */
  title: RefObject<HTMLHeadingElement>;
  /** The real wordmark text: measured for its pills, held hidden while they grow */
  titleBase: RefObject<HTMLSpanElement>;
  /** Empty layer at the wordmark's origin; the intro fills it with its pills */
  pills: RefObject<HTMLSpanElement>;
  /** Hosts the wordmark glint (its ::after) */
  titleInk: RefObject<HTMLSpanElement>;
  /** Tagline wrapper (a ripple target); its ripple delay starts the tagline */
  tagline: RefObject<HTMLDivElement>;
  sparkleOne: RefObject<HTMLSpanElement>;
  sparkleTwo: RefObject<HTMLSpanElement>;
  annotation: RefObject<HTMLDivElement>;
}

export type HeroProps = {
  refs: HeroRefs;
  /** Resting wordmark glow (dark only), once the camera has landed */
  restingGlow: boolean;
  /** The skull has docked into the nav (hero skull scrolled away) */
  docked: boolean;
  /** Measured left bearing of the wordmark's first bar, px */
  subIndent: number | null;
  role: { start: boolean; delayMs?: number };
  onTitlePointerEnter?: () => void;
};

const DISCORD_INVITE = Socials.Discord;

/**
 * The homepage hero (spec §8): skull left, the Sixtyfour wordmark right, the
 * rotating tagline and the CTAs (primary, ghost, quiet) flush with the
 * wordmark's first bar. No
 * entrance of its own — the intro in app/HomePage.tsx choreographs it.
 */
export function Hero({
  refs,
  restingGlow,
  docked,
  subIndent,
  role,
  onTitlePointerEnter,
}: HeroProps) {
  return (
    <HeroSection>
      <HeroColumn>
        {/* IndieWeb h-card microformat for identity verification */}
        <div
          className="h-card"
          style={{
            position: "absolute",
            width: 1,
            height: 1,
            overflow: "hidden",
            clip: "rect(0,0,0,0)",
            whiteSpace: "nowrap",
          }}
        >
          <a className="u-url" rel="me" href="https://nev.so">
            Blake
          </a>
          <a rel="me" href="https://lounge.nev.so/@nevulo">
            Mastodon
          </a>
          <a rel="me" href="https://github.com/Nevvulo">
            GitHub
          </a>
        </div>

        <HeaderContainer>
          <TitleRow>
            {/* No entrance animation here — the intro's dot, pills and
                ripple ARE the entrance */}
            <MarkRow>
              {/*<HeroNote ref={refs.annotation}>
                <StaticAnnotation tone="ink" rotate={-6} arrow="down-left">
                  hi, i'm blake <Heart />
                </StaticAnnotation>
              </HeroNote>*/}

              {/* Not a ripple target: the intro pops the skull's inner fill
                  in on its own beat, once the wordmark has formed */}
              <LogoWrapper ref={refs.logo} $docked={docked}>
                <SkullMark size="100%" label="Nevulo Logo" />
                {/*<SparkleTwo ref={refs.sparkleTwo} aria-hidden="true">
                  <Sparkle size={9} tone="honey" />
                </SparkleTwo>*/}
              </LogoWrapper>

              <TitleColumn>
                <NevuloTitle
                  ref={refs.title}
                  $glow={restingGlow}
                  onPointerEnter={onTitlePointerEnter}
                >
                  <TitleInk ref={refs.titleInk}>
                    {/* Real text — held hidden only while the intro's pills grow */}
                    <TitleBase ref={refs.titleBase} data-hero-mark="">
                      nevulo
                    </TitleBase>
                    <PillLayer ref={refs.pills} aria-hidden="true" />
                    <SparkleOne ref={refs.sparkleOne} aria-hidden="true">
                      <Sparkle size={12} tone="rose" twinkle />
                    </SparkleOne>
                  </TitleInk>
                </NevuloTitle>

                <HeroSubRow
                  style={
                    subIndent !== null
                      ? ({ paddingLeft: subIndent, "--sub-indent": `${subIndent}px` } as CSSProperties)
                      : undefined
                  }
                >
                  <TaglineSlot ref={refs.tagline} data-ripple="plain">
                    <RotatingRole start={role.start} startDelayMs={role.delayMs} />
                  </TaglineSlot>
                  <HeroCTAs>
                    <Button variant="primary" href={ROUTES.WORK.ROOT} data-ripple="blur">
                      view my work
                    </Button>
                    <Button variant="ghost" href={ROUTES.INFO} data-ripple="blur">
                      get in touch
                    </Button>
                    <Button
                      variant="quiet"
                      href={DISCORD_INVITE}
                      rel="noopener noreferrer"
                      icon={<FontAwesomeIcon icon={faDiscord} />}
                      data-ripple="blur"
                    >
                      join my discord
                    </Button>
                  </HeroCTAs>
                </HeroSubRow>
              </TitleColumn>
            </MarkRow>
          </TitleRow>
        </HeaderContainer>
      </HeroColumn>
    </HeroSection>
  );
}

/** Hidden until the intro (or its head-script failsafe) hands the hero over */
const heldForIntro = css`
  html.intro-pending & {
    opacity: 0;
  }
`;

const HeroSection = styled.section`
  position: relative;
  display: flex;
  align-items: center;
  min-height: 88svh;
  padding: calc(72px + env(safe-area-inset-top, 0px)) 0 32px;
`;

/** As the page scrolls, the hero settles back a touch and fades (held for the
    first tenth so a small scroll changes nothing). The sink is kept small so
    the hero leaves with the scroll instead of lingering under the nav. */
const heroRecede = keyframes`
  10% {
    opacity: 1;
  }
  to {
    translate: 0 2vh;
    scale: 0.975;
    opacity: 0;
  }
`;

const HeroColumn = styled.div`
  width: min(100% - 2 * var(--gutter), var(--col-hero));
  margin-inline: auto;
  display: flex;
  flex-direction: column;

  /* CSS scroll timeline only (no JS, no listeners); elsewhere it stays put.
     Individual translate/scale so it never fights a transform. */
  @supports (animation-timeline: scroll()) {
    @media (prefers-reduced-motion: no-preference) {
      transform-origin: 50% 35%;
      animation: ${heroRecede} linear both;
      /* after the shorthand, which resets it */
      animation-timeline: scroll(root block);
      animation-range: 0 40vh;
    }
  }

  /* Not while the intro's camera runs (scrolling is locked then anyway): the
     animation makes the column a layer of its own, and under the camera's
     scale a layer's origin drops its subpixel offset — the hero would be
     drawn up to a pixel off, and the intro's dot hands off to it exactly */
  [data-camera] & {
    animation: none;
  }
`;

/* The three wrappers below shrink-wrap the mark + wordmark row, so the
   wordmark's box (and so the intro's pill layer) spans exactly its content */
const HeaderContainer = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 1rem;
  flex: 1;
`;

const TitleRow = styled.div`
  display: flex;
  align-items: center;
`;

const MarkRow = styled.div`
  --hero-skull: clamp(56px, 7.5vw, 104px);
  --hero-skull-space: clamp(4px, 2vw, 28px);
  /* how far the wordmark column sits in from the skull's left edge */
  --hero-indent: calc(var(--hero-skull) + var(--hero-skull-space) + 12px);
  position: relative;
  display: flex;
  align-items: flex-start;
  gap: 12px;
  width: 100%;

  @media (max-width: 400px) {
    --hero-skull: 44px;
    --hero-skull-space: 2px;
  }
`;

/** "hi, i'm blake ♡", pinned above the "n" with its arrow at the skull */
const HeroNote = styled.div`
  position: absolute;
  left: calc(var(--hero-skull) + 8px);
  top: -1.6em;
  z-index: 1;
  font-size: 18px;
  white-space: nowrap;
  transform-origin: left bottom;
  pointer-events: none;
  ${heldForIntro}

  /* the hero note is a fixed 18px (annotations elsewhere scale down) */
  & > p {
    font-size: 18px;
  }

  @media (max-width: 599px) {
    display: none;
  }
`;

const LogoWrapper = styled.div<{ $docked: boolean }>`
  position: relative;
  display: flex;
  width: var(--hero-skull);
  height: var(--hero-skull);
  flex-shrink: 0;
  /* optically center against the wordmark now that the row is top-aligned */
  margin-top: clamp(0px, 1vw, 12px);
  margin-right: var(--hero-skull-space);
  /* crossfade with the navbar-docked skull while scrolling past */
  opacity: ${(p) => (p.$docked ? 0 : 1)};
  transition: opacity 300ms var(--ease-silk);
  ${heldForIntro}
`;

/** Sparkle S2: a one-shot honey glint at the skull's bottom-left */
const SparkleTwo = styled.span`
  position: absolute;
  left: 6%;
  bottom: 8%;
  translate: -50% 50%;
  display: inline-flex;
  opacity: 0;
  pointer-events: none;

  @media (max-width: 599px) {
    display: none;
  }
`;

/** Column holding the wordmark and the row beneath it (keeps them left-aligned).
    Tight gap: the wordmark and tagline read as one phrase. */
const TitleColumn = styled.div`
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
  flex: 1;
`;

/* Note: no BLED/SCAN glitch animation here — the intro's pills are measured
   from the rendered glyphs, so the metrics must stay constant. */
const NevuloTitle = styled.h1<{ $glow: boolean }>`
  display: block;
  position: relative;
  color: var(--ink);
  font-family: var(--font-display);
  font-weight: 400;
  font-variation-settings:
    "BLED" 0,
    "SCAN" 0;
  line-height: 1;
  font-size: clamp(44px, 8.5vw, 124px);
  text-wrap: nowrap;
  margin-bottom: 0px;
  margin-top: 0px;
  letter-spacing: -0.03em;
  transition: filter 700ms var(--ease-silk);

  /* Under 360px the nowrap wordmark (~5.8em wide) shrinks below 44px so the
     skull, gap, wordmark and sparkle S1 fit inside the gutters. The intro
     measures its pills from the live size, so it follows along. */
  @media (max-width: 359px) {
    font-size: min(44px, calc((100vw - 2 * var(--gutter) - 64px) / 5.9));
  }
`;

const wordmarkFill = css`
  background: var(--grad-wordmark);
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;

  @media (forced-colors: active) {
    background: none;
    -webkit-text-fill-color: currentColor;
  }
`;

/**
 * Hugs the wordmark's glyphs: positions sparkle S1 and carries the glint — an
 * aria-free ::after copy of "nevulo" with a moving white band clipped to the
 * text (the one sanctioned background-position animation).
 */
const TitleInk = styled.span`
  position: relative;
  display: inline-block;

  &::after {
    content: "nevulo";
    /* empty alt text: the copy must not read as "nevulo nevulo" */
    content: "nevulo" / "";
    position: absolute;
    inset: 0;
    background: linear-gradient(
        105deg,
        transparent 40%,
        var(--wordmark-glint, rgba(255, 255, 255, 0.85)) 50%,
        transparent 60%
      )
      0 0 / 250% 100%;
    -webkit-background-clip: text;
    background-clip: text;
    -webkit-text-fill-color: transparent;
    opacity: 0;
    pointer-events: none;
  }

  html[data-theme="light"] & {
    --wordmark-glint: rgba(255, 255, 255, 0.7);
  }
`;

const TitleBase = styled.span`
  display: inline-block;
  ${wordmarkFill}
`;

/**
 * The intro's pills (app/HomePage.tsx fills it): one box per capsule of the
 * wordmark, over its glyph's ink, filled with the wordmark's gradient as
 * framed on the text. The intro's clip-path gives each its shape; at the end
 * the real text shows beneath them and the layer fades away.
 */
const PillLayer = styled.span`
  position: absolute;
  left: 0;
  top: 0;
  pointer-events: none;

  & > span {
    position: absolute;
    background: var(--grad-wordmark) no-repeat;
  }

  @media (forced-colors: active) {
    & > span {
      forced-color-adjust: none;
      background: CanvasText;
    }
  }
`;

/** Sparkle S1 at the "o"'s top-right shoulder; pops in, then twinkles */
const SparkleOne = styled.span`
  position: absolute;
  left: calc(100% - 0.04em);
  top: -0.2em;
  translate: -50% -50%;
  display: inline-flex;
  line-height: 0;
  pointer-events: none;
  ${heldForIntro}
`;

/** Tagline with the CTAs beneath it, flush with the wordmark's first bar. The
    static padding approximates Sixtyfour's left side bearing; the
    runtime-measured value (inline style) replaces it once fonts load. */
const HeroSubRow = styled.div`
  --sub-indent: calc(clamp(44px, 8.5vw, 124px) * 0.055);
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  padding-left: var(--sub-indent);
`;

const TaglineSlot = styled.div`
  max-width: 100%;
`;

/** Call-to-action row, a separate beat under the tagline: one filled pill,
    one glass pill, then a quiet text link set slightly apart. On phones the
    row steps out from behind the skull to the column's full width: the two
    pills become an equal-width pair with the link centred beneath, so it
    never wraps into a staircase. */
const HeroCTAs = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  margin-top: 36px;

  @media (max-width: 599px) {
    margin-top: 28px;
  }

  @media (min-width: 600px) {
    & > a:last-child {
      margin-left: 8px;
    }
  }

  @media (max-width: 430px) {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    align-self: stretch;
    gap: 12px 8px;
    margin-left: calc(-1 * (var(--hero-indent) + var(--sub-indent)));

    /* the link keeps its own width (its tap area stays the label) */
    & > a:last-child {
      grid-column: 1 / -1;
      justify-self: center;
    }
  }
`;
