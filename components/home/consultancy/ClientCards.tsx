"use client";

import { useEffect, useRef, useState } from "react";
import styled, { keyframes } from "styled-components";
import { CONSULTANCY } from "@/constants/consultancy";

/** How long each card holds before the next fades in */
const DWELL_MS = 4200;

/**
 * Where Blake has shipped: one card at a time, cross-fading every few seconds.
 * Every card sits in the same grid cell, so the stack is always as tall as the
 * tallest and nothing shifts as they swap. The pills underneath show which is
 * up (the active one fills over the dwell) and jump straight to a card.
 * Hovering or focusing the card holds it; under reduced motion nothing
 * rotates on its own and the pills still switch.
 */
export function ClientCards() {
  const { clients, clientsLabel } = CONSULTANCY;
  const [active, setActive] = useState(0);
  const [held, setHeld] = useState(false);
  const [auto, setAuto] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  // Rotate only while on screen, in a visible tab, with motion allowed
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let onScreen = false;
    const update = () => setAuto(onScreen && !document.hidden && !reduced.matches);
    const observer = new IntersectionObserver(
      (entries) => {
        onScreen = entries[entries.length - 1]?.isIntersecting ?? false;
        update();
      },
      { threshold: 0.4 },
    );
    observer.observe(el);
    document.addEventListener("visibilitychange", update);
    reduced.addEventListener("change", update);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
      reduced.removeEventListener("change", update);
    };
  }, []);

  const running = auto && !held;

  // biome-ignore lint/correctness/useExhaustiveDependencies: `active` restarts the dwell after every swap, including a manual one
  useEffect(() => {
    if (!running) return;
    const timer = window.setTimeout(
      () => setActive((index) => (index + 1) % clients.length),
      DWELL_MS,
    );
    return () => window.clearTimeout(timer);
  }, [running, active, clients.length]);

  return (
    <Root ref={rootRef}>
      <Label>{clientsLabel}</Label>

      <Stack
        onPointerEnter={() => setHeld(true)}
        onPointerLeave={() => setHeld(false)}
        onFocus={() => setHeld(true)}
        onBlur={() => setHeld(false)}
      >
        {clients.map((client, index) => (
          <Card
            key={client.name}
            data-active={index === active ? "" : undefined}
            aria-hidden={index !== active}
          >
            <LogoTile>
              {/* biome-ignore lint/performance/noImgElement: small static logos, nothing to optimise */}
              <img src={client.logo} alt="" width={40} height={40} loading="lazy" />
            </LogoTile>
            <CardText>
              <CardTop>
                <Name>{client.name}</Name>
                <Years>{client.years}</Years>
              </CardTop>
              <Role>{client.role}</Role>
              <Detail>{client.detail}</Detail>
            </CardText>
          </Card>
        ))}
      </Stack>

      <Pips role="tablist" aria-label="Companies">
        {clients.map((client, index) => (
          <Pip
            key={client.name}
            type="button"
            role="tab"
            aria-selected={index === active}
            aria-label={client.name}
            onClick={() => setActive(index)}
          >
            <PipFill
              // restart the fill whenever this pip becomes the active one
              key={index === active ? `on-${active}` : "off"}
              data-state={index !== active ? "off" : running ? "run" : "hold"}
            />
          </Pip>
        ))}
      </Pips>
    </Root>
  );
}

const Root = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  width: 100%;
`;

const Label = styled.p`
  margin: 0;
  font-family: var(--font-hand);
  font-variation-settings: var(--hand-axes);
  font-size: 15px;
  color: var(--rose);
  rotate: -1deg;
`;

const Stack = styled.div`
  display: grid;
  width: min(100%, 520px);
`;

const Card = styled.article`
  grid-area: 1 / 1;
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 16px 20px 16px 16px;
  border-radius: var(--r-xl);
  text-align: left;
  background: var(--surface);
  border: 1px solid var(--surface-border);
  box-shadow: var(--surface-shadow);
  opacity: 0;
  visibility: hidden;
  translate: 0 6px;
  filter: blur(6px);
  transition:
    opacity 700ms var(--ease-silk),
    translate 700ms var(--ease-silk),
    filter 700ms var(--ease-silk),
    visibility 0s linear 700ms;

  &[data-active] {
    opacity: 1;
    visibility: visible;
    translate: 0 0;
    filter: blur(0);
    /* the incoming card waits a beat for the outgoing one to clear */
    transition-delay: 180ms, 180ms, 180ms, 0s;
  }

  @media (prefers-reduced-motion: reduce) {
    translate: none;
    filter: none;
    transition: none;
  }
`;

/** Logos sit on one light tile each, so four different marks read as a set */
const LogoTile = styled.span`
  flex: none;
  display: grid;
  place-items: center;
  width: 60px;
  height: 60px;
  border-radius: var(--r-md);
  background: #fff;
  box-shadow:
    inset 0 0 0 1px rgba(42, 22, 48, 0.08),
    0 6px 16px -8px rgba(6, 2, 8, 0.5);

  img {
    display: block;
    width: 40px;
    height: 40px;
    object-fit: contain;
  }
`;

const CardText = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  flex: 1;
`;

const CardTop = styled.div`
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
`;

const Name = styled.h3`
  margin: 0;
  font-family: var(--font-serif-display);
  font-variation-settings: var(--fr-sub);
  font-size: clamp(20px, 0.6vw + 17px, 24px);
  font-weight: 460;
  letter-spacing: -0.015em;
  line-height: 1.15;
  color: var(--ink);
`;

const Years = styled.span`
  flex: none;
  font-family: var(--font-sans);
  font-size: 12.5px;
  font-variant-numeric: tabular-nums;
  color: var(--ink-faint);
`;

const Role = styled.p`
  margin: 0;
  font-family: var(--font-sans);
  font-size: 14px;
  font-weight: 500;
  line-height: 1.35;
  color: var(--rose);
`;

const Detail = styled.p`
  margin: 2px 0 0;
  font-family: var(--font-sans);
  font-size: 14px;
  line-height: 1.4;
  color: var(--ink-muted);
  text-wrap: pretty;
`;

const Pips = styled.div`
  display: flex;
  gap: 6px;
`;

/** A pill, like the wordmark's: a 4px bar inside a taller hit area */
const Pip = styled.button`
  position: relative;
  width: 28px;
  height: 24px;
  padding: 0;
  border: 0;
  background: none;
  cursor: pointer;

  &::before {
    content: "";
    position: absolute;
    inset: 10px 0;
    border-radius: var(--r-pill);
    background: var(--hairline-strong);
    transition: background var(--dur-micro) var(--ease-silk);
  }

  @media (hover: hover) {
    &:hover::before {
      background: color-mix(in srgb, var(--ink) 34%, transparent);
    }
  }

  &:focus-visible {
    outline: 2px solid var(--focus);
    outline-offset: 2px;
    border-radius: var(--r-pill);
  }
`;

const fill = keyframes`
  from { scale: 0 1; }
  to { scale: 1 1; }
`;

const PipFill = styled.span`
  position: absolute;
  inset: 10px 0;
  border-radius: var(--r-pill);
  background: var(--rose-fill);
  transform-origin: left center;
  scale: 0 1;

  &[data-state="run"] {
    animation: ${fill} ${DWELL_MS}ms linear forwards;
  }

  &[data-state="hold"] {
    scale: 1 1;
  }
`;
