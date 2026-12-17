"use client";

import { useEffect, useRef, useState } from "react";
import styled, { css, keyframes } from "styled-components";

/**
 * Rotating tagline under the wordmark, read as "nevulo ships software.".
 * Cycles through phrases with a per-character blur/pop/fade transition (same
 * feel as the iOS 26 clock's numeric content transition): the old phrase
 * dissolves at once on a decelerating curve, the new one follows a beat
 * later, so the two never overlap illegibly. Animates transform/opacity/filter only so it
 * stays on the compositor. The final "." of every phrase is a rose full stop.
 *
 * The cycle pauses while the tagline is off-screen or the tab is hidden, and
 * resumes with a full hold. Under reduced motion the first phrase stays put.
 */
const PHRASES = [
  "ships software.",
  "creates games.",
  "envisions ideas.",
  "writes articles.",
  "produces music.",
  "works with people.",
  "manages communities.",
  "provides great experiences.",
  "builds little empires.",
  "runs the show.",
];

const HOLD_MS = 3600;
const CHAR_STAGGER_MS = 16;
const CHAR_DURATION_MS = 520;
/** The leaving phrase: quicker and tighter than the entry. It runs on silk
 *  (front-loaded), so each old glyph is nearly gone within its first ~70ms */
const OUT_STAGGER_MS = 10;
const OUT_DURATION_MS = 240;
/** After a swap, the new phrase waits this long so the old one clears first:
 *  every old glyph is at ≤0.12 opacity before the new glyph in its place
 *  passes 0.5 */
const ENTER_LAG_MS = 140;

/** Default pause after `start` flips true before the first phrase blurs in.
 *  The homepage intro passes its own (the tagline's ripple delay) instead. */
const START_DELAY_MS = 550;

export type RotatingRoleProps = {
  start?: boolean;
  /** ms between `start` flipping true and the first phrase blurring in (default 550) */
  startDelayMs?: number;
};

export function RotatingRole({ start = true, startDelayMs = START_DELAY_MS }: RotatingRoleProps) {
  const [index, setIndex] = useState(0);
  const [leaving, setLeaving] = useState<number | null>(null);
  const [running, setRunning] = useState(false);
  const [animate, setAnimate] = useState(true);
  // Set on the first swap; every later phrase enters behind its predecessor
  const [swapped, setSwapped] = useState(false);
  const [onScreen, setOnScreen] = useState(true);
  const [pageVisible, setPageVisible] = useState(true);
  const wrapperRef = useRef<HTMLParagraphElement>(null);

  // Begin from nothing: the first phrase animates in only once started. A new
  // delay (e.g. the intro being skipped) re-times the wait from now.
  useEffect(() => {
    if (!start || running) return;
    setAnimate(!window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    const timeout = setTimeout(() => setRunning(true), Math.max(0, startDelayMs));
    return () => clearTimeout(timeout);
  }, [start, running, startDelayMs]);

  // Only cycle while someone can see it: watch the viewport and the tab once
  // the first phrase is up (the intro's first start is left alone)
  useEffect(() => {
    if (!running) return;
    const onVisibility = () => setPageVisible(document.visibilityState !== "hidden");
    onVisibility();
    document.addEventListener("visibilitychange", onVisibility);
    const el = wrapperRef.current;
    let observer: IntersectionObserver | undefined;
    if (el && typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(
        (entries) => {
          const entry = entries[entries.length - 1];
          if (entry) setOnScreen(entry.isIntersecting);
        },
        { threshold: 0 },
      );
      observer.observe(el);
    }
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      observer?.disconnect();
    };
  }, [running]);

  // Reduced motion never cycles; a pause clears the interval, and resuming
  // starts a fresh one, so the phrase on screen always gets a full hold
  const cycling = running && animate && onScreen && pageVisible;
  useEffect(() => {
    if (!cycling) return;
    const interval = setInterval(() => {
      setSwapped(true);
      setIndex((current) => {
        setLeaving(current);
        return (current + 1) % PHRASES.length;
      });
    }, HOLD_MS);
    return () => clearInterval(interval);
  }, [cycling]);

  // Drop the leaving layer once its characters have animated out
  useEffect(() => {
    if (leaving === null) return;
    const longest = (PHRASES[leaving]?.length ?? 0) * OUT_STAGGER_MS + OUT_DURATION_MS;
    const timeout = setTimeout(() => setLeaving(null), longest);
    return () => clearTimeout(timeout);
  }, [leaving]);

  return (
    <Wrapper ref={wrapperRef}>
      {/* The animated layers are aria-hidden; assistive tech reads this copy
          (aria-label is not allowed to name a paragraph) */}
      <span className="visually-hidden">{`Nevulo ${PHRASES.join(" ")}`}</span>
      <noscript>{PHRASES[0]}</noscript>
      {leaving !== null && animate && (
        <Layer key={`out-${leaving}`} aria-hidden="true">
          <PhraseChars phrase={PHRASES[leaving] ?? ""} out animate />
        </Layer>
      )}
      {running && (
        <Layer key={`in-${index}`} $current aria-hidden="true">
          {/* the lag is fixed per layer (not tied to the leaving layer's
              lifetime), so clearing that layer never re-times this one */}
          <PhraseChars
            phrase={PHRASES[index] ?? ""}
            animate={animate}
            lagMs={swapped ? ENTER_LAG_MS : 0}
          />
        </Layer>
      )}
    </Wrapper>
  );
}

function PhraseChars({
  phrase,
  out,
  animate,
  lagMs = 0,
}: {
  phrase: string;
  out?: boolean;
  animate: boolean;
  lagMs?: number;
}) {
  const last = phrase.length - 1;
  return (
    <>
      {phrase.split("").map((char, i) => (
        <Char
          // biome-ignore lint/suspicious/noArrayIndexKey: characters are positional by definition
          key={i}
          $out={out}
          $delay={out ? i * OUT_STAGGER_MS : lagMs + i * CHAR_STAGGER_MS}
          $animate={animate}
          $stop={i === last && char === "."}
        >
          {char === " " ? " " : char}
        </Char>
      ))}
    </>
  );
}

const charIn = keyframes`
  from {
    opacity: 0;
    transform: translateY(0.42em) scale(0.94);
    filter: blur(9px);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
    filter: blur(0);
  }
`;

const charOut = keyframes`
  from {
    opacity: 1;
    transform: translateY(0) scale(1);
    filter: blur(0);
  }
  to {
    opacity: 0;
    transform: translateY(-0.28em) scale(0.96);
    filter: blur(6px);
  }
`;

/* Tagline recipe (spec §3.3): Fraunces italic, lowercase */
const Wrapper = styled.p`
  position: relative;
  margin: 0;
  min-height: 1.4em;
  font-family: var(--font-serif-display);
  font-style: italic;
  font-variation-settings: var(--fr-tagline);
  font-weight: 380;
  font-size: clamp(20px, 2.4vw, 32px);
  letter-spacing: -0.01em;
  line-height: 1.4;
  text-transform: lowercase;
  white-space: nowrap;
  color: var(--ink);
`;

const Layer = styled.span<{ $current?: boolean }>`
  display: inline-flex;
  ${(props) =>
    !props.$current &&
    css`
      position: absolute;
      inset: 0;
      pointer-events: none;
    `}
`;

const Char = styled.span<{ $out?: boolean; $delay: number; $animate?: boolean; $stop?: boolean }>`
  display: inline-block;
  ${(props) =>
    props.$stop &&
    css`
      color: var(--rose-fill);
    `}

  ${(props) =>
    props.$animate &&
    (
      props.$out
        ? css`
          animation: ${charOut} ${OUT_DURATION_MS}ms var(--ease-silk) both;
          animation-delay: ${props.$delay}ms;
        `
        : css`
          animation: ${charIn} ${CHAR_DURATION_MS}ms var(--ease-silk) both;
          animation-delay: ${props.$delay}ms;
        `
    )}

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;
