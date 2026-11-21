"use client";

import { type CSSProperties, useEffect, useId, useRef, useState } from "react";
import styled, { keyframes } from "styled-components";
import { Sparkle } from "@/components/decor/Sparkle";
import { SectionHeader } from "@/components/editorial/SectionHeader";
import { DrawOnLine } from "@/components/motion/DrawOn";
import { FadeUp, useRevealRef } from "@/components/motion/FadeUp";
import { Button } from "@/components/ui/Button";
import { TextLink } from "@/components/ui/TextLink";
import Socials from "@/constants/socials";
import { Chapter } from "./typography";

/** The chapter's anchor; the masthead's "say hi" scrolls here */
export const SAY_HI_ID = "say-hi";
/** The old anchor, still linked as /info#contact */
const CONTACT_ALIAS_ID = "contact";

const PLATFORMS = [
  { name: "github", handle: "@Nevvulo", href: Socials.GitHub },
  { name: "linkedin", handle: "Blake Ward", href: Socials.LinkedIn },
  { name: "twitch", handle: "@Nevvulo", href: Socials.Twitch },
  { name: "youtube", handle: "@Nevvulo", href: Socials.YouTube },
  { name: "reddit", handle: "r/Nevulo", href: Socials.Reddit },
  { name: "mastodon", handle: "@nevulo", href: Socials.Mastodon },
] as const;

/** Each row's hairline draws 50ms after the last; its text follows 150ms later */
const ROW_STAGGER_MS = 50;

/**
 * Chapter 4, "say hi" (spec §9.6, header structure C): the email as one big
 * prose link with a copy button, then the platforms as typographic rows on
 * self-drawing hairlines, the security notice and a handwritten sign-off.
 */
export function SayHi() {
  const listRef = useRevealRef<HTMLUListElement>();
  const titleId = useId();

  return (
    <Chapter id={SAY_HI_ID} tabIndex={-1} aria-labelledby={titleId}>
      <AliasAnchor id={CONTACT_ALIAS_ID} aria-hidden="true" />
      <SectionHeader
        id={titleId}
        annotation="inbox's open"
        title="say hi"
        lede="For collabs, freelance work, or just to tell me you liked a thing."
      />

      <EmailRow>
        <Email href={`mailto:${Socials.Email}`}>{Socials.Email}</Email>
        <CopyEmail />
      </EmailRow>

      <PlatformList ref={listRef} data-reveal-scope="">
        {PLATFORMS.map((platform, i) => (
          <li key={platform.name} style={{ "--i": i } as CSSProperties}>
            <RowRule origin="left" duration={700} delay={i * ROW_STAGGER_MS} />
            <PlatformLink href={platform.href} target="_blank" rel="me noreferrer">
              <PlatformName>
                {platform.name}
                <External aria-hidden="true">↗</External>
              </PlatformName>
              <Handle>{platform.handle}</Handle>
            </PlatformLink>
          </li>
        ))}
      </PlatformList>

      <Notice forwardedAs="p" size="sm">
        Reporting a security vulnerability or privacy concern in one of my projects? Please reach
        out via email above.
      </Notice>

      <SignOff size="sm" delay={120}>
        <span>
          talk soon <Sparkle size={11} tone="rose" pop={{ delay: 360 }} /> b
        </span>
      </SignOff>
    </Chapter>
  );
}

/* ---- Copy button ---------------------------------------------------------- */

const COPIED_HOLD_MS = 1600;
const COPIED_EXIT_MS = 200;

type CopiedState = { key: number; phase: "idle" | "in" | "out" };

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // denied or unavailable: fall back to a selection copy below
  }
  try {
    const field = document.createElement("textarea");
    field.value = text;
    field.setAttribute("readonly", "");
    field.style.cssText = "position:fixed;top:0;left:0;opacity:0;pointer-events:none";
    document.body.appendChild(field);
    field.select();
    const copied = document.execCommand("copy");
    field.remove();
    return copied;
  } catch {
    return false;
  }
}

/** A ghost "copy" pill; a handwritten "copied!" pops beside it, then drifts off */
function CopyEmail() {
  const [copied, setCopied] = useState<CopiedState>({ key: 0, phase: "idle" });
  const timers = useRef<number[]>([]);

  const clearTimers = () => {
    for (const timer of timers.current) window.clearTimeout(timer);
    timers.current = [];
  };

  // drop any pending hide on unmount
  useEffect(
    () => () => {
      for (const timer of timers.current) window.clearTimeout(timer);
    },
    [],
  );

  const handleCopy = async () => {
    if (!(await copyText(Socials.Email))) return;
    clearTimers();
    setCopied((state) => ({ key: state.key + 1, phase: "in" }));
    timers.current = [
      window.setTimeout(() => setCopied((state) => ({ ...state, phase: "out" })), COPIED_HOLD_MS),
      window.setTimeout(
        () => setCopied((state) => ({ ...state, phase: "idle" })),
        COPIED_HOLD_MS + COPIED_EXIT_MS,
      ),
    ];
  };

  return (
    <CopyWrap>
      <Button variant="ghost" size="sm" onClick={handleCopy} aria-label="copy email address">
        copy
      </Button>
      <CopiedStatus aria-live="polite">
        {copied.phase !== "idle" && (
          <Copied key={copied.key} data-phase={copied.phase}>
            copied! <Sparkle size={10} tone="rose" />
          </Copied>
        )}
      </CopiedStatus>
    </CopyWrap>
  );
}

/* ---- Styles --------------------------------------------------------------- */

const AliasAnchor = styled.span`
  position: absolute;
  top: 0;
  left: 0;
  width: 0;
  height: 0;
  scroll-margin-top: 96px;
`;

const EmailRow = styled(FadeUp)`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 14px 22px;
`;

const Email = styled(TextLink)`
  min-width: 0;
  font-family: var(--font-serif-display);
  font-style: italic;
  font-variation-settings: var(--fr-title);
  font-size: clamp(26px, 3.4vw, 44px);
  font-weight: 360;
  letter-spacing: -0.02em;
  line-height: 1.15;
  overflow-wrap: anywhere;
  text-decoration-thickness: 2px;
  text-underline-offset: 0.16em;
`;

const CopyWrap = styled.div`
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 12px;
`;

/* <output> is a polite live region (role="status"): "copied!" is announced */
const CopiedStatus = styled.output`
  display: inline-flex;
  min-width: 6em;
`;

const copiedIn = keyframes`
  from {
    opacity: 0;
    transform: scale(0.6) rotate(-12deg);
  }
  to {
    opacity: 1;
    transform: scale(1) rotate(-4deg);
  }
`;

const copiedOut = keyframes`
  from {
    opacity: 1;
    transform: rotate(-4deg);
  }
  to {
    opacity: 0;
    transform: translateY(-4px) rotate(-4deg);
  }
`;

const fadeIn = keyframes`
  from { opacity: 0; }
  to { opacity: 1; }
`;

const fadeOut = keyframes`
  from { opacity: 1; }
  to { opacity: 0; }
`;

const Copied = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-family: var(--font-hand);
  font-variation-settings: var(--hand-axes);
  font-size: 17px;
  font-weight: 450;
  line-height: 1;
  color: var(--rose);
  transform: rotate(-4deg);
  transform-origin: left center;
  animation: ${copiedIn} var(--dur-petal) var(--ease-petal) both;

  &[data-phase="out"] {
    animation: ${copiedOut} ${COPIED_EXIT_MS}ms var(--ease-exit) forwards;
  }

  @media (prefers-reduced-motion: reduce) {
    transform: none;
    animation: ${fadeIn} 200ms linear both;

    &[data-phase="out"] {
      animation: ${fadeOut} ${COPIED_EXIT_MS}ms linear forwards;
    }
  }
`;

const PlatformList = styled.ul`
  margin: clamp(28px, 4vw, 40px) 0 0;
  padding: 0;
  list-style: none;

  @media (min-width: 760px) {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    column-gap: clamp(32px, 5vw, 72px);
  }

  li {
    position: relative;
  }
`;

const RowRule = styled(DrawOnLine)`
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 1px;
  background: var(--hairline);
`;

const External = styled.span`
  display: inline-block;
  margin-left: 0.22em;
  font-family: var(--font-sans);
  font-size: 0.4em;
  font-weight: 500;
  vertical-align: 0.9em;
  color: var(--rose);
  opacity: 0;
  transition:
    opacity var(--dur-micro) var(--ease-silk),
    transform var(--dur-hover) var(--ease-silk);
`;

const PlatformName = styled.span`
  display: inline-block;
  font-family: var(--font-serif-display);
  font-style: normal;
  font-variation-settings: var(--fr-title);
  font-size: clamp(24px, 1.2vw + 16px, 30px);
  font-weight: 340;
  letter-spacing: -0.02em;
  line-height: 1.1;
  text-transform: lowercase;
  color: var(--ink);
  transition:
    transform var(--dur-hover) var(--ease-silk),
    color var(--dur-micro) var(--ease-silk);
`;

const Handle = styled.span`
  flex: none;
  font-family: var(--font-sans);
  font-size: 15px;
  font-weight: 500;
  letter-spacing: 0.005em;
  color: var(--ink-faint);
`;

const PlatformLink = styled.a`
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 16px;
  padding: 14px 0 12px;
  text-decoration: none;

  @media (hover: hover) {
    &:hover ${PlatformName} {
      transform: translateX(8px);
      color: var(--rose);
    }

    &:hover ${External} {
      opacity: 1;
      transform: translate(2px, -2px);
    }
  }

  &:focus-visible ${PlatformName} {
    color: var(--rose);
  }

  &:focus-visible ${External} {
    opacity: 1;
  }

  @media (prefers-reduced-motion: reduce) {
    &:hover ${PlatformName}, &:hover ${External} {
      transform: none;
    }
  }

  /* entrance: each row's text follows its hairline by 150ms (spec §9.6) */
  html.reveal-ready ${PlatformList}:not(.is-in) & {
    opacity: 0;
  }

  @media (prefers-reduced-motion: no-preference) {
    html.reveal-ready ${PlatformList}:not(.is-in) & {
      translate: 0 10px;
      filter: blur(4px);
    }

    html.reveal-ready ${PlatformList}.is-in & {
      transition-property: opacity, translate, filter;
      transition-duration: 520ms, 720ms, 600ms;
      transition-timing-function: var(--ease-silk);
      transition-delay: calc(var(--i, 0) * ${ROW_STAGGER_MS}ms + 150ms);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    html.reveal-ready ${PlatformList}.is-in & {
      transition: opacity 400ms linear calc(var(--i, 0) * ${ROW_STAGGER_MS}ms + 150ms);
    }
  }
`;

const Notice = styled(FadeUp)`
  max-width: 64ch;
  margin: 28px 0 0;
  font-family: var(--font-sans);
  font-size: 13.5px;
  font-weight: 500;
  letter-spacing: 0.005em;
  line-height: 1.45;
  color: var(--ink-faint);
`;

const SignOff = styled(FadeUp)`
  display: flex;
  justify-content: flex-end;
  margin-top: clamp(32px, 5vw, 48px);

  > span {
    display: inline-flex;
    align-items: center;
    gap: 0.35em;
    font-family: var(--font-hand);
    font-variation-settings: var(--hand-axes);
    font-size: 20px;
    font-weight: 450;
    line-height: 1.2;
    color: var(--rose);
    transform: rotate(-4deg);
    transform-origin: right center;
  }
`;
