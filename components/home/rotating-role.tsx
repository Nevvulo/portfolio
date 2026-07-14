"use client";

import { useEffect, useState } from "react";
import styled, { css } from "styled-components";

/**
 * Rotating tagline under the wordmark. Cycles through phrases with a
 * per-character blur/pop/fade transition (same feel as the iOS 26 clock's
 * numeric content transition). Animates transform/opacity/filter only so it
 * stays on the compositor.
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
];

const HOLD_MS = 2600;
const CHAR_STAGGER_MS = 16;
const CHAR_DURATION_MS = 520;

/** Pause after `start` flips true before the first phrase blurs in (lets the
 *  social icons' fade land first) */
const START_DELAY_MS = 550;

export function RotatingRole({ start = true }: { start?: boolean }) {
  const [index, setIndex] = useState(0);
  const [leaving, setLeaving] = useState<number | null>(null);
  const [running, setRunning] = useState(false);
  const [animate, setAnimate] = useState(true);

  // Begin from nothing: the first phrase animates in only once started
  useEffect(() => {
    if (!start || running) return;
    setAnimate(!window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    const timeout = setTimeout(() => setRunning(true), START_DELAY_MS);
    return () => clearTimeout(timeout);
  }, [start, running]);

  useEffect(() => {
    if (!running) return;
    const interval = setInterval(() => {
      setIndex((current) => {
        setLeaving(current);
        return (current + 1) % PHRASES.length;
      });
    }, HOLD_MS);
    return () => clearInterval(interval);
  }, [running]);

  // Drop the leaving layer once its characters have animated out
  useEffect(() => {
    if (leaving === null) return;
    const longest = (PHRASES[leaving]?.length ?? 0) * CHAR_STAGGER_MS + CHAR_DURATION_MS;
    const timeout = setTimeout(() => setLeaving(null), longest);
    return () => clearTimeout(timeout);
  }, [leaving]);

  return (
    <Wrapper aria-label={`Nevulo ${PHRASES.join(" ")}`}>
      <noscript>{PHRASES[0]}</noscript>
      {leaving !== null && animate && (
        <Layer key={`out-${leaving}`} aria-hidden="true">
          {(PHRASES[leaving] ?? "").split("").map((char, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: characters are positional by definition
            <Char key={i} $out $delay={i * CHAR_STAGGER_MS} $animate>
              {char === " " ? " " : char}
            </Char>
          ))}
        </Layer>
      )}
      {running && (
      <Layer key={`in-${index}`} $current aria-hidden="true">
        {(PHRASES[index] ?? "").split("").map((char, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: characters are positional by definition
          <Char key={i} $delay={i * CHAR_STAGGER_MS} $animate={animate}>
            {char === " " ? " " : char}
          </Char>
        ))}
      </Layer>
      )}
    </Wrapper>
  );
}

const Wrapper = styled.p`
  position: relative;
  margin: 0;
  min-height: 1.5em;
  font-family: var(--font-serif-display);
  font-style: italic;
  font-weight: 420;
  font-variation-settings: "opsz" 40;
  font-size: clamp(19px, 2.4vw, 30px);
  letter-spacing: -0.01em;
  line-height: 1.5;
  white-space: nowrap;
  color: ${(props) => props.theme.contrast};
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

const Char = styled.span<{ $out?: boolean; $delay: number; $animate?: boolean }>`
  display: inline-block;
  will-change: transform, filter, opacity;

  ${(props) =>
    props.$animate &&
    css`
      animation: ${props.$out ? "roleCharOut" : "roleCharIn"} ${CHAR_DURATION_MS}ms
        cubic-bezier(0.16, 1, 0.3, 1) both;
      animation-delay: ${props.$delay}ms;
    `}

  @keyframes roleCharIn {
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
  }

  @keyframes roleCharOut {
    from {
      opacity: 1;
      transform: translateY(0) scale(1);
      filter: blur(0);
    }
    to {
      opacity: 0;
      transform: translateY(-0.42em) scale(0.94);
      filter: blur(9px);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;
