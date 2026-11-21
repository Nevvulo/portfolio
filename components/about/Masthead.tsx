"use client";

import { MapPin, Sparkles } from "lucide-react";
import type { MouseEvent } from "react";
import { useEffect, useId, useState } from "react";
import styled, { css } from "styled-components";
import { Annotation } from "@/components/decor/Annotation";
import { Sparkle } from "@/components/decor/Sparkle";
import { SocialLinks } from "@/components/generics/social-links";
import { prefersReducedMotion } from "@/components/motion/reveal";
import { Button } from "@/components/ui/Button";
import { SAY_HI_ID } from "./SayHi";

const ERASE_TOTAL_MS = 1600;

/**
 * Whiteboard-erase entrance for the masthead text only. The text is masked by
 * an SVG whose single zigzag path — stroked with a thick round cap, i.e. a
 * circular eraser head — is drawn on via an animated stroke-dashoffset.
 * Wherever the "eraser" has passed, the real text shows through; everywhere
 * else stays hidden, exactly like rubbing out a board left → right, top to
 * bottom. The rough in-out spline (0.7 0.02 0.26 0.99) gives each stroke the
 * shove-then-drag cadence of a real erasure.
 */
function eraseMaskSvg(beginS: number, durS: number) {
  return encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 520" preserveAspectRatio="none">` +
      `<path d="M -140 40 L 1040 120 L -140 260 L 1040 350 L -140 490" ` +
      `fill="none" stroke="#fff" stroke-width="200" stroke-linecap="round" stroke-linejoin="round" ` +
      `pathLength="100" stroke-dasharray="100" stroke-dashoffset="100">` +
      `<animate attributeName="stroke-dashoffset" from="100" to="0" begin="${beginS}s" dur="${durS}s" ` +
      `fill="freeze" calcMode="spline" keySplines="0.7 0.02 0.26 0.99" keyTimes="0;1"/>` +
      `</path></svg>`,
  );
}

/** The whole text column, as one board */
const ERASE_MASK_SVG = eraseMaskSvg(0.15, 1.15);

/** Applies the erase mask while active, then lifts it entirely (belt-and-braces:
    if the mask ever failed to animate, the text still becomes visible). */
function useEraseReveal() {
  const [erasing, setErasing] = useState(true);

  useEffect(() => {
    if (prefersReducedMotion()) {
      setErasing(false);
      return;
    }
    const timer = setTimeout(() => setErasing(false), ERASE_TOTAL_MS);
    return () => clearTimeout(timer);
  }, []);

  return erasing;
}

const eraseMask = (svg: string) => css`
  -webkit-mask-image: url("data:image/svg+xml,${svg}");
  mask-image: url("data:image/svg+xml,${svg}");
  -webkit-mask-repeat: no-repeat;
  mask-repeat: no-repeat;
  -webkit-mask-size: 100% 100%;
  mask-size: 100% 100%;

  @media (prefers-reduced-motion: reduce) {
    -webkit-mask-image: none;
    mask-image: none;
  }
`;

/** Social icons follow the erase: 1100ms + 50ms each (spec §9.2) */
const SOCIALS_REVEAL = { immediate: true, baseDelay: 1100, stagger: 50 } as const;
/** The note is written just after the eraser has cleared the top line */
const ANNOTATION_DELAY_MS = 450;

/** Smoothly scrolls to "say hi" and hands it focus, keeping the hash in the URL */
function scrollToSayHi(event: MouseEvent<HTMLAnchorElement | HTMLButtonElement>) {
  const target = document.getElementById(SAY_HI_ID);
  if (!target) return;
  event.preventDefault();
  target.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
  window.history.pushState(null, "", `#${SAY_HI_ID}`);
  target.focus({ preventScroll: true });
}

/**
 * The /info masthead (spec §9.2): the display H1 "hı, i'm blake" with a
 * sparkle for its dot, the lede, one candy action, the résumé, and the
 * socials, in one text column revealed by the circular-eraser mask.
 */
export function Masthead() {
  const erasing = useEraseReveal();
  const titleId = useId();

  return (
    <Root aria-labelledby={titleId}>
      <TextColumn $erasing={erasing}>
        <Head>
          <Annotation arrow="down-right" immediate delay={ANNOTATION_DELAY_MS}>
            hello, internet
          </Annotation>
          <Title id={titleId} aria-label="hi, i'm blake">
            <span className="visually-hidden">hi, i'm blake</span>
            <span aria-hidden="true">
              h
              <Dotless>
                ı
                <Dot>
                  <Sparkle
                    size="inline"
                    tone="rose"
                    pop={{ delay: 650 }}
                    twinkle
                    style={DOT_SIZE}
                  />
                </Dot>
              </Dotless>
              , i'm blake
            </span>
          </Title>
        </Head>

        <Body>
          <Lede>
            Engineer, producer, artist. I'm passionate about giving people the best experiences
            because that's what they deserve.
          </Lede>
          <Meta>
            <li>
              <MapPin size={15} strokeWidth={1.8} aria-hidden="true" />
              Melbourne, Australia
            </li>
            <li>
              <Sparkles size={15} strokeWidth={1.8} aria-hidden="true" />
              <a href="/#consultancy">taking on freelance projects</a>
            </li>
          </Meta>
          <Actions>
            <Button href={`#${SAY_HI_ID}`} onClick={scrollToSayHi}>
              say hi
            </Button>
            <Button
              variant="ghost"
              href="/resume.pdf"
              target="_blank"
              rel="noreferrer"
              trailing="download"
            >
              résumé
            </Button>
          </Actions>
          <Socials
            direction="row"
            platforms={["github", "linkedin", "twitch", "youtube", "mastodon"]}
            reveal={SOCIALS_REVEAL}
          />
        </Body>
      </TextColumn>
    </Root>
  );
}

/** The dot is a 0.42em sparkle hovering over the stem (tuned against Fraunces' x-height) */
const DOT_SIZE = { width: "0.42em", height: "0.42em" };

/* ---- Layout ------------------------------------------------------------- */

const Root = styled.section`
  padding-top: clamp(24px, 6vh, 72px);
`;

const TextColumn = styled.div<{ $erasing: boolean }>`
  ${(p) => p.$erasing && eraseMask(ERASE_MASK_SVG)}
`;

const Head = styled.div``;

const Body = styled.div`
  margin-top: 28px;
`;

/* ---- Type ----------------------------------------------------------------- */

/** Display H1 (spec §3.3): Fraunces roman, the wonky display axes */
const Title = styled.h1`
  margin: 14px 0 0;
  font-family: var(--font-serif-display);
  font-style: normal;
  font-variation-settings: var(--fr-display);
  font-size: clamp(60px, 7vw + 28px, 148px);
  font-weight: 360;
  letter-spacing: -0.035em;
  line-height: 0.92;
  text-transform: lowercase;
  text-wrap: balance;
  color: var(--ink);
`;

const Dotless = styled.span`
  position: relative;
  display: inline-block;
`;

const Dot = styled.span`
  position: absolute;
  top: -0.08em;
  left: 50%;
  margin-left: -0.21em;
  display: flex;
  line-height: 0;
  pointer-events: none;
`;

const Lede = styled.p`
  max-width: 36ch;
  margin: 0;
  font-family: var(--font-serif-display);
  font-style: italic;
  font-variation-settings: var(--fr-text);
  font-size: clamp(20px, 0.9vw + 16px, 28px);
  font-weight: 360;
  letter-spacing: -0.005em;
  line-height: 1.38;
  color: var(--ink-muted);
`;

/** Two plain facts under the lede: where, and whether he's available */
const Meta = styled.ul`
  display: flex;
  flex-wrap: wrap;
  gap: 8px 22px;
  margin: 20px 0 0;
  padding: 0;
  list-style: none;
  font-family: var(--font-sans);
  font-size: 14.5px;
  font-weight: 500;
  color: var(--ink-muted);

  li {
    display: inline-flex;
    align-items: center;
    gap: 7px;
  }

  svg {
    flex: none;
    color: var(--rose);
  }

  a {
    color: inherit;
    text-decoration: underline;
    text-decoration-color: var(--hairline-strong);
    text-underline-offset: 3px;
    transition: text-decoration-color var(--dur-micro) var(--ease-silk);
  }

  a:hover {
    text-decoration-color: var(--rose);
  }
`;

const Actions = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  margin-top: 28px;
`;

const Socials = styled(SocialLinks)`
  margin-top: 28px;
`;
