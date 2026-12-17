"use client";

import {
  type HTMLAttributes,
  type ReactNode,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
} from "react";
import styled from "styled-components";

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

export type SupporterTicketProps = {
  /** Top half, above the perforation: badge, tier name, price */
  stub: ReactNode;
  /** Bottom half: perks and the action */
  children: ReactNode;
  className?: string;
} & Omit<HTMLAttributes<HTMLDivElement>, "children">;

/**
 * The featured supporter tier as a printed ticket (spec §7.8): a top-lit
 * --ticket-paper shell with a 1px --grad-rosewater border, two die-cut
 * notches and a dashed perforation between the stub and the body. It rests
 * on a --ticket-shadow contact drop-shadow traced from the masked shell, with
 * the --ticket-ambient shadow on the unmasked wrapper beneath it.
 *
 * The tear always falls between the price and the perks, whatever the content
 * height: the perforation is drawn on the stub's lower edge (pure CSS), and
 * the notches are cut at that seam once a ResizeObserver has measured it.
 * Server HTML and no-JS visitors get the perforation without notches rather
 * than notches in the wrong place.
 *
 * Hover (and a keyboard focus on its link): the ticket lifts and tips
 * (translateY(-4px) rotate(-0.6deg), 520ms petal) while a pre-painted
 * --glow-honey pseudo fades in; it settles back on silk and presses in
 * briefly. The glow lives on the unmasked wrapper so the notch mask never
 * clips it. Only the wrapper moves: the inner link is never transformed.
 */
export function SupporterTicket({ stub, children, className, ...rest }: SupporterTicketProps) {
  const shellRef = useRef<HTMLDivElement>(null);
  const stubRef = useRef<HTMLDivElement>(null);

  const measure = useCallback(() => {
    const shell = shellRef.current;
    const top = stubRef.current;
    if (!shell || !top) return;
    shell.style.setProperty("--tear", `${top.offsetTop + top.offsetHeight}px`);
    // the notch mask only applies once the seam is known
    shell.setAttribute("data-tear", "");
  }, []);

  useIsoLayoutEffect(() => {
    measure();
    const top = stubRef.current;
    if (!top || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(top);
    return () => observer.disconnect();
  }, [measure]);

  return (
    <Ticket className={className} data-ticket="" {...rest}>
      <Shell ref={shellRef}>
        <Stub ref={stubRef}>{stub}</Stub>
        <Body>{children}</Body>
      </Shell>
    </Ticket>
  );
}

const NOTCH = "12px";

const Ticket = styled.div`
  position: relative;
  isolation: isolate;
  display: flex;
  flex-direction: column;
  width: min(100%, 380px);
  border-radius: var(--r-xl);
  /* contact shadow traced from the masked shell, so each cut keeps a rim of
     shade; the ambient shadow is the ::after below */
  filter: var(--ticket-shadow);
  transition: transform 680ms var(--ease-silk);

  /* ambient shadow on the unmasked rounded rect, under the honey glow. A
     box-shadow only paints outside its box, so it never fills the notches. */
  &::after {
    content: "";
    position: absolute;
    inset: 0;
    z-index: -2;
    border-radius: inherit;
    box-shadow: var(--ticket-ambient);
    pointer-events: none;
  }

  /* pre-painted honey glow; only its opacity animates */
  &::before {
    content: "";
    position: absolute;
    inset: 0;
    z-index: -1;
    border-radius: inherit;
    box-shadow: 0 22px 48px -16px var(--glow-honey);
    opacity: 0;
    transition: opacity var(--dur-petal) var(--ease-silk);
    pointer-events: none;
  }

  &:has(a:focus-visible) {
    transform: translateY(-4px) rotate(-0.6deg);
    transition: transform var(--dur-petal) var(--ease-petal);
  }

  &:has(a:focus-visible)::before {
    opacity: 1;
  }

  @media (hover: hover) {
    &:hover {
      transform: translateY(-4px) rotate(-0.6deg);
      transition: transform var(--dur-petal) var(--ease-petal);
    }

    &:hover::before {
      opacity: 1;
    }
  }

  &:active {
    transform: translateY(-2px) rotate(-0.4deg) scale(0.99);
    transition: transform var(--dur-press) var(--ease-silk);
  }

  @media (prefers-reduced-motion: reduce) {
    &,
    &:hover,
    &:active,
    &:has(a:focus-visible) {
      transform: none;
    }
  }
`;

const Shell = styled.div`
  position: relative;
  display: flex;
  flex: 1;
  flex-direction: column;
  border: 1px solid transparent;
  border-radius: var(--r-xl);
  background:
    var(--ticket-paper) padding-box,
    var(--grad-rosewater) border-box;
  box-shadow: var(--ticket-inset);
  color: var(--ink);

  /* die-cut notches on the measured seam (mask coordinates are border-box: +1px) */
  &[data-tear] {
    -webkit-mask:
      radial-gradient(circle ${NOTCH} at 0 calc(var(--tear) + 1px), #0000 98%, #000),
      radial-gradient(circle ${NOTCH} at 100% calc(var(--tear) + 1px), #0000 98%, #000);
    -webkit-mask-composite: source-in;
    mask:
      radial-gradient(circle ${NOTCH} at 0 calc(var(--tear) + 1px), #0000 98%, #000),
      radial-gradient(circle ${NOTCH} at 100% calc(var(--tear) + 1px), #0000 98%, #000);
    mask-composite: intersect;
  }

  @media (forced-colors: active) {
    border-color: CanvasText;
  }
`;

const Stub = styled.div`
  position: relative;
  padding: 28px 28px 26px;

  /* perforation, on the stub's lower edge: it needs no measuring */
  &::after {
    content: "";
    position: absolute;
    top: 100%;
    left: 22px;
    right: 22px;
    border-top: 1px dashed var(--hairline-strong);
    pointer-events: none;
  }
`;

const Body = styled.div`
  display: flex;
  flex: 1;
  flex-direction: column;
  padding: 26px 28px 28px;
`;
