"use client";

import Head from "next/head";
import { useRouter } from "next/router";
import { useEffect, useMemo } from "react";
import styled from "styled-components";
import { Annotation } from "@/components/decor/Annotation";
import { FadeUp } from "@/components/motion/FadeUp";
import { RiseWords } from "@/components/motion/RiseWords";
import { SimpleNavbar } from "@/components/navbar/simple";
import { Button } from "@/components/ui/Button";
import { TextLink } from "@/components/ui/TextLink";
import { ROUTES } from "@/constants/routes";
import { useVeil, type VeilSettings } from "@/lib/veil-store";
import { useUser } from "@/src/lib/auth";

export type AuthEntryMode = "sign-in" | "sign-up";

const DEFAULT_RETURN_TO = ROUTES.AUTH.ACCOUNT;

/** Calm, slow wax: a doorway, not a destination */
const AUTH_VEIL: Partial<VeilSettings> = {
  intensity: 0.75,
  dimTo: 0.72,
  motion: "live",
  warm: 0.15,
  heroBoost: false,
};

const COPY: Record<
  AuthEntryMode,
  {
    note: string;
    title: string;
    lede: string;
    action: string;
    switchPrompt: string;
    switchLabel: string;
    headTitle: string;
    headDescription: string;
  }
> = {
  "sign-in": {
    note: "hello again",
    title: "sign in",
    lede: "Your account is how you comment and react on posts, keep your supporter perks and open the vault.",
    action: "continue",
    switchPrompt: "New here?",
    switchLabel: "make an account →",
    headTitle: "Sign in | Nevulo",
    headDescription: "Sign in to your Nevulo account",
  },
  "sign-up": {
    note: "pull up a chair",
    title: "make an account",
    lede: "An account lets you comment and react on posts, collect supporter perks and open the vault.",
    action: "continue",
    switchPrompt: "Already have one?",
    switchLabel: "sign in →",
    headTitle: "Sign up | Nevulo",
    headDescription: "Create your Nevulo account",
  },
};

/** Pages that would bounce straight back here (or loop through the auth routes) */
const AUTH_LOOP = /^\/(sign-in|sign-up|auth)(\/|\?|#|$)/i;

/**
 * Only same-origin relative paths survive: a single leading "/", no "//" or
 * "/\" (protocol-relative), no control characters, and never an auth route.
 */
export function safeReturnTo(raw: unknown): string {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (typeof value !== "string" || value.length === 0 || value.length > 2048) {
    return DEFAULT_RETURN_TO;
  }
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) {
    return DEFAULT_RETURN_TO;
  }
  // biome-ignore lint/suspicious/noControlCharactersInRegex: rejecting them is the point
  if (/[\u0000-\u001f\u007f\\]/.test(value)) return DEFAULT_RETURN_TO;
  if (AUTH_LOOP.test(value)) return DEFAULT_RETURN_TO;
  return value;
}

/**
 * The branded doorway for /sign-in and /sign-up. Credentials are collected by
 * the hosted login, so the one action here is a full-page navigation to the
 * redirecting route handler (`/auth/sign-in` or `/auth/sign-up`), carrying a
 * sanitised `returnTo` (Clerk-era `redirect_url` is still accepted). Visitors
 * who are already signed in are sent straight on to `returnTo`.
 */
export function AuthEntry({ mode }: { mode: AuthEntryMode }) {
  useVeil(AUTH_VEIL);
  const router = useRouter();
  const { isLoaded, isSignedIn } = useUser();
  const copy = COPY[mode];

  const returnTo = useMemo(
    () => safeReturnTo(router.query.returnTo ?? router.query.redirect_url),
    [router.query.returnTo, router.query.redirect_url],
  );

  const query = returnTo === DEFAULT_RETURN_TO ? "" : `?returnTo=${encodeURIComponent(returnTo)}`;
  const actionHref = `/auth/${mode}?returnTo=${encodeURIComponent(returnTo)}`;
  const otherHref = `${mode === "sign-in" ? ROUTES.AUTH.SIGN_UP : ROUTES.AUTH.SIGN_IN}${query}`;
  const alreadySignedIn = isLoaded && isSignedIn;

  useEffect(() => {
    // wait for the query string too, or a deep returnTo would be lost to the default
    if (!alreadySignedIn || !router.isReady) return;
    window.location.replace(returnTo);
  }, [alreadySignedIn, router.isReady, returnTo]);

  return (
    <Page>
      {/* no navbar title: the H1 below is the page's only title */}
      <SimpleNavbar />

      <Main>
        <NoteSlot>
          <Annotation immediate rotate={-4}>
            {copy.note}
          </Annotation>
        </NoteSlot>

        <Title>
          <RiseWords as="h1" text={copy.title} immediate delay={80} />
        </Title>

        <Lede forwardedAs="p" immediate delay={260}>
          {copy.lede}
        </Lede>

        {alreadySignedIn ? (
          // biome-ignore lint/a11y/useSemanticElements: renders as a block <p> (with a link) via FadeUp; <output> would change its layout
          <Status forwardedAs="p" size="sm" immediate delay={340} role="status">
            You&apos;re already signed in, taking you on now.{" "}
            <TextLink href={returnTo}>Go now</TextLink>
          </Status>
        ) : (
          <Actions size="sm" immediate delay={340}>
            {/* `external` + `_self` keeps this a plain <a>: the route handler
                redirects to the hosted login, so it needs a full page load */}
            <Button href={actionHref} external target="_self" rel="nofollow" trailing="arrow">
              {copy.action}
            </Button>
            <Hint>
              You&apos;ll choose how to {mode === "sign-in" ? "sign in" : "sign up"} on the next
              screen.
            </Hint>
          </Actions>
        )}

        <Footer size="sm" immediate delay={420}>
          {!alreadySignedIn && (
            <Switch>
              {copy.switchPrompt}{" "}
              <TextLink href={otherHref} variant="standalone">
                {copy.switchLabel}
              </TextLink>
            </Switch>
          )}
          <Button href={ROUTES.ROOT} variant="quiet" size="sm" trailing={null}>
            back to the homepage
          </Button>
        </Footer>
      </Main>

      <Head>
        <title>{copy.headTitle}</title>
        <meta name="description" content={copy.headDescription} />
        <meta name="robots" content="noindex, nofollow" key="robots" />
      </Head>
    </Page>
  );
}

/* No background of its own: the site-wide lava veil shows through */
const Page = styled.div`
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  min-height: 100svh;
  width: 100%;
  overflow-x: clip;
`;

const Main = styled.main`
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: min(100% - 2 * var(--gutter), 640px);
  margin: 0 auto;
  padding: 24px 0 clamp(72px, 12vh, 140px);
  text-align: center;
`;

const NoteSlot = styled.div`
  margin-bottom: 6px;
`;

const Title = styled.div`
  max-width: 100%;

  h1 {
    margin: 0;
    font-family: var(--font-serif-display);
    font-style: italic;
    font-variation-settings: var(--fr-title);
    font-size: clamp(48px, 5vw + 24px, 96px);
    font-weight: 360;
    letter-spacing: -0.03em;
    line-height: 0.95;
    text-transform: lowercase;
    color: var(--ink);
    text-wrap: balance;
    overflow-wrap: anywhere;
  }
`;

const Lede = styled(FadeUp)`
  max-width: 40ch;
  margin: 20px 0 0;
  font-family: var(--font-serif-display);
  font-style: italic;
  font-variation-settings: var(--fr-text);
  font-size: clamp(18px, 0.8vw + 15px, 24px);
  font-weight: 360;
  letter-spacing: -0.005em;
  line-height: 1.4;
  color: var(--ink-muted);
  text-wrap: balance;
`;

const Actions = styled(FadeUp)`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
  margin-top: 32px;
`;

const Hint = styled.p`
  margin: 0;
  font-family: var(--font-sans);
  font-size: 13.5px;
  line-height: 1.45;
  color: var(--ink-faint);
`;

const Status = styled(FadeUp)`
  margin: 32px 0 0;
  font-family: var(--font-sans);
  font-size: 15px;
  line-height: 1.5;
  color: var(--ink-muted);
`;

const Footer = styled(FadeUp)`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  margin-top: clamp(40px, 6vh, 56px);
  padding-top: 24px;
  width: min(100%, 320px);
  border-top: 1px solid var(--hairline);
`;

const Switch = styled.p`
  margin: 0;
  font-family: var(--font-sans);
  font-size: 15px;
  line-height: 1.5;
  color: var(--ink-muted);
`;
