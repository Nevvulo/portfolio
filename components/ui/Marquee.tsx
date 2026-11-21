"use client";

import { Pause, Play } from "lucide-react";
import { type CSSProperties, useEffect, useRef, useState } from "react";
import styled, { keyframes } from "styled-components";
import { Sparkle } from "@/components/decor/Sparkle";
import { useReveal } from "@/components/motion/reveal";

export type MarqueeProps = {
  items: string[];
  /** Accessible name for the band */
  ariaLabel: string;
  /** default 60 */
  speedPxPerSec?: number;
  className?: string;
};

/** Separator sparkles are 0.5em of the item size */
const SEPARATOR_SIZE: CSSProperties = { width: "0.5em", height: "0.5em" };

/** Before the track is measured, assume a copy is this wide */
const FALLBACK_COPY_PX = 2400;

/**
 * The site's only marquee (spec §9.4): a full-bleed row of Fraunces italic
 * items separated by rose sparkles, drifting left at a constant 60px/s with an
 * 80px edge fade. It pauses on hover, on focus-within, and with the visible
 * pause toggle. It fades in when it scrolls into view and starts moving 400ms
 * later. Under reduced motion it is a static, wrapped line.
 */
export function Marquee({ items, ariaLabel, speedPxPerSec = 60, className }: MarqueeProps) {
  const ref = useReveal<HTMLDivElement>();
  const copyRef = useRef<HTMLUListElement>(null);
  const [paused, setPaused] = useState(false);
  const [copyWidth, setCopyWidth] = useState<number | null>(null);

  // One loop = one copy's width; keep the speed constant as fonts/viewport change
  useEffect(() => {
    const copy = copyRef.current;
    if (!copy || typeof ResizeObserver === "undefined") return;
    const measure = () => setCopyWidth(copy.getBoundingClientRect().width);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(copy);
    return () => observer.disconnect();
  }, []);

  const loopSeconds = (copyWidth || FALLBACK_COPY_PX) / Math.max(1, speedPxPerSec);

  const renderItems = () =>
    items.map((item, i) => (
      // biome-ignore lint/suspicious/noArrayIndexKey: items are a fixed, ordered list
      <Item key={i}>
        {item}
        <Separator>
          <Sparkle size="inline" tone="rose" style={SEPARATOR_SIZE} />
        </Separator>
      </Item>
    ));

  return (
    <Band
      ref={ref}
      role="region"
      aria-label={ariaLabel}
      className={className}
      data-reveal-scope=""
      data-paused={paused ? "" : undefined}
      style={{ "--marquee-loop": `${loopSeconds.toFixed(2)}s` } as CSSProperties}
    >
      <Viewport>
        <Track>
          <Copy ref={copyRef}>{renderItems()}</Copy>
          <Copy aria-hidden="true" data-marquee-clone="">
            {renderItems()}
          </Copy>
        </Track>
      </Viewport>
      <Toggle
        type="button"
        aria-label="pause"
        aria-pressed={paused}
        title={paused ? "play" : "pause"}
        onClick={() => setPaused((value) => !value)}
      >
        {paused ? <Play size={13} aria-hidden="true" /> : <Pause size={13} aria-hidden="true" />}
      </Toggle>
    </Band>
  );
}

const Band = styled.div`
  position: relative;
  /* full-bleed out of the centred page column */
  width: 100vw;
  max-width: 100vw;
  margin-inline: calc(50% - 50vw);
  padding: 8px 0 44px;
  overflow: hidden;
  opacity: 1;

  html.reveal-ready &:not(.is-in) {
    opacity: 0;
  }

  html.reveal-ready &.is-in {
    transition: opacity 600ms var(--ease-silk);
  }
`;

const Viewport = styled.div`
  overflow: hidden;
  -webkit-mask-image: linear-gradient(
    to right,
    transparent,
    black 80px,
    black calc(100% - 80px),
    transparent
  );
  mask-image: linear-gradient(to right, transparent, black 80px, black calc(100% - 80px), transparent);

  @media (prefers-reduced-motion: reduce) {
    -webkit-mask-image: none;
    mask-image: none;
  }
`;

const drift = keyframes`
  from {
    transform: translate3d(0, 0, 0);
  }
  to {
    transform: translate3d(-50%, 0, 0);
  }
`;

const Track = styled.div`
  display: flex;
  width: max-content;

  @media (prefers-reduced-motion: no-preference) {
    /* no JS: drift from the start; with JS: start 400ms after the fade-in */
    html:not(.reveal-ready) & {
      animation: ${drift} var(--marquee-loop, 40s) linear infinite;
    }

    html.reveal-ready ${Band}.is-in & {
      animation: ${drift} var(--marquee-loop, 40s) linear 400ms infinite;
    }

    ${Band}:hover &,
    ${Band}:focus-within &,
    ${Band}[data-paused] & {
      animation-play-state: paused;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    width: auto;
    flex-wrap: wrap;
    justify-content: center;
    padding-inline: var(--gutter);
  }
`;

const Copy = styled.ul`
  display: flex;
  flex: none;
  align-items: center;
  margin: 0;
  padding: 0;
  list-style: none;

  @media (prefers-reduced-motion: reduce) {
    flex: initial;
    flex-wrap: wrap;
    justify-content: center;
    row-gap: 4px;

    &[data-marquee-clone] {
      display: none;
    }
  }
`;

const Item = styled.li`
  display: inline-flex;
  align-items: center;
  font-family: var(--font-serif-display);
  font-style: italic;
  font-variation-settings: var(--fr-title);
  font-weight: 360;
  font-size: clamp(36px, 5vw, 64px);
  line-height: 1.15;
  letter-spacing: -0.02em;
  color: var(--ink);
  white-space: nowrap;
`;

const Separator = styled.span`
  display: inline-flex;
  align-items: center;
  padding: 0 0.5em;

  /* the static wrapped line has no trailing separator */
  @media (prefers-reduced-motion: reduce) {
    li:last-child > & {
      display: none;
    }
  }
`;

const Toggle = styled.button`
  position: absolute;
  right: var(--gutter);
  bottom: 4px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  padding: 0;
  border-radius: var(--r-pill);
  border: 1px solid var(--hairline-strong);
  background: transparent;
  color: var(--ink-muted);
  cursor: pointer;
  transition:
    color var(--dur-micro) var(--ease-silk),
    border-color var(--dur-micro) var(--ease-silk);

  svg {
    display: block;
  }

  @media (hover: hover) {
    &:hover {
      color: var(--ink);
      border-color: color-mix(in srgb, var(--rose) 60%, transparent);
    }
  }

  &[aria-pressed="true"] {
    color: var(--rose);
  }

  @media (prefers-reduced-motion: reduce) {
    display: none;
  }
`;
