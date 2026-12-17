import { Crown, Loader2 } from "lucide-react";
import Head from "next/head";
import Link from "next/link";
import { type ReactNode, useEffect, useState } from "react";
import styled, { css, keyframes } from "styled-components";
import { Sparkle } from "@/components/decor/Sparkle";
import { FadeUp, FadeUpGroup } from "@/components/motion/FadeUp";
import { RiseWords } from "@/components/motion/RiseWords";
import { SimpleNavbar } from "@/components/navbar/simple";
import { Button } from "@/components/ui/Button";
import { useVeil, type VeilSettings } from "@/lib/veil-store";
import { SignedIn, SignedOut, useUser } from "@/src/lib/auth";

type ClerkPlan = "super_legend" | "super_legend_2" | null;

/** The support pages' veil (spec §10.2 /support), at full glow for the thank-you */
const THANKS_VEIL: Partial<VeilSettings> = {
  intensity: 1,
  dimTo: 0.75,
  motion: "live",
  warm: 0.6,
  heroBoost: false,
};

interface NextStep {
  text: ReactNode;
  href?: string;
  /** Opens in a new tab */
  newTab?: boolean;
}

export default function SupportThanks() {
  useVeil(THANKS_VEIL);
  const { user } = useUser();
  const [syncStatus, setSyncStatus] = useState<"syncing" | "synced" | "error">("syncing");
  const [founderNumber, setFounderNumber] = useState<number | null>(null);
  const [clerkPlan, setClerkPlan] = useState<ClerkPlan>(null);

  // Sync supporter status on mount
  useEffect(() => {
    if (!user) return;

    const doSync = async () => {
      try {
        const res = await fetch("/api/supporter/sync", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
        });

        if (res.ok) {
          const data = await res.json();
          setSyncStatus("synced");
          if (data.status?.founderNumber) {
            setFounderNumber(data.status.founderNumber);
          }
          if (data.status?.clerkPlan) {
            setClerkPlan(data.status.clerkPlan);
          }
        } else {
          setSyncStatus("error");
        }
      } catch {
        setSyncStatus("error");
      }
    };

    // Syncs straight from Stripe, so it does not wait on the webhook
    doSync();
  }, [user]);

  const isSuperLegend2 = clerkPlan === "super_legend_2";
  const tierIcon = isSuperLegend2 ? "/brand/skull-legend-2.svg" : "/brand/skull-legend.svg";
  const tierName = isSuperLegend2 ? "Super Legend II" : "Super Legend";

  const nextSteps: NextStep[] = [
    {
      text: "Join the exclusive Discord channel for supporters",
      href: "https://discord.gg/nevulo",
      newTab: true,
    },
    {
      text: `Visit the Nevulounge for special ${isSuperLegend2 ? "tier 2" : "supporter"} access`,
      href: "https://lounge.nev.so",
    },
    { text: "Check out the Legend Vault for downloadables", href: "/vault" },
    { text: "Your badge will appear on your profile" },
    { text: "Look out for early access content + drops in the Nevulounge" },
  ];

  return (
    <ThanksView>
      <SimpleNavbar />

      <Main>
        <SignedIn>
          <Hero>
            <TitleWrap>
              <RiseWords
                as="h1"
                words={[
                  "you",
                  "are",
                  "a",
                  <Tier key="super">Super</Tier>,
                  <Tier key="legend">
                    Legend
                    {isSuperLegend2 && <Numeral> II</Numeral>}
                  </Tier>,
                ]}
                label={`you are a ${tierName}`}
                immediate
                delay={80}
              />
              <TitleSparkle>
                <Sparkle size={14} tone="honey" pop={{ delay: 900 }} />
              </TitleSparkle>
            </TitleWrap>

            <Lede forwardedAs="p" immediate delay={260}>
              Thank you so much for your support, {user?.firstName || "friend"}. Your subscription
              means the world to me.
            </Lede>
          </Hero>

          {syncStatus === "synced" && clerkPlan && (
            <TierIcon size="sm">
              {/* biome-ignore lint/performance/noImgElement: static brand SVG */}
              <img src={tierIcon} alt={tierName} width={72} height={72} />
            </TierIcon>
          )}

          {syncStatus === "syncing" && (
            // biome-ignore lint/a11y/useSemanticElements: renders as a block <p> via FadeUp; <output> would change its layout
            <SyncStatus forwardedAs="p" size="sm" immediate delay={340} role="status">
              <Spinner aria-hidden="true">
                <Loader2 size={16} />
              </Spinner>
              Setting up your perks…
            </SyncStatus>
          )}

          {syncStatus === "synced" && founderNumber && (
            <FounderCard size="sm">
              <FounderBadge>
                <Crown size={18} strokeWidth={1.75} aria-hidden="true" />
                Founder #{founderNumber}
              </FounderBadge>
              <FounderText>
                Congratulations. You&apos;re one of the first 10 supporters and have earned the
                exclusive <strong>Founder</strong> badge. This badge is permanent and will be
                displayed on your profile forever.
              </FounderText>
            </FounderCard>
          )}

          {syncStatus === "synced" && !founderNumber && (
            // biome-ignore lint/a11y/useSemanticElements: renders as a block <p> via FadeUp; <output> would change its layout
            <SyncStatus forwardedAs="p" size="sm" role="status">
              Your perks are ready.
            </SyncStatus>
          )}

          <WhatNext>
            <WhatNextTitle forwardedAs="h2" size="sm">
              What&apos;s next?
            </WhatNextTitle>
            <NextList forwardedAs="ul" size="sm" stagger={60}>
              {nextSteps.map((step, i) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: fixed list that never reorders; one item's text varies by tier, so it isn't a stable key
                <NextItem key={i}>
                  {step.href ? (
                    <NextLink
                      href={step.href}
                      target={step.newTab ? "_blank" : undefined}
                      rel={step.newTab ? "noopener noreferrer" : undefined}
                    >
                      <NextText>{step.text}</NextText>
                      <NextGlyph aria-hidden="true" data-glyph={step.newTab ? "external" : "arrow"}>
                        {step.newTab ? "↗" : "→"}
                      </NextGlyph>
                    </NextLink>
                  ) : (
                    <NextStatic>
                      <NextText>{step.text}</NextText>
                    </NextStatic>
                  )}
                </NextItem>
              ))}
            </NextList>
          </WhatNext>

          <ButtonRow size="sm">
            <Button href="/">Back to Home</Button>
            <Button variant="ghost" href="/support">
              View Subscription
            </Button>
          </ButtonRow>
        </SignedIn>

        <SignedOut>
          <Hero>
            <TitleWrap>
              <RiseWords as="h1" text="Thank you" immediate delay={80} />
            </TitleWrap>
            <Lede forwardedAs="p" immediate delay={260}>
              Please sign in to view your subscription details.
            </Lede>
          </Hero>
          <ButtonRow size="sm" immediate delay={340}>
            <Button href="/auth/sign-in?returnTo=/support/thanks">Sign In</Button>
          </ButtonRow>
        </SignedOut>
      </Main>

      <Head>
        <title>Thank you | Nevulo</title>
        <meta name="robots" content="noindex, nofollow" key="robots" />
        <meta name="description" content="Thank you for becoming a Super Legend supporter!" />
      </Head>
    </ThanksView>
  );
}

// ============================================
// STYLED COMPONENTS
// ============================================

/* No opaque background: the global lava veil shows through */
const ThanksView = styled.div`
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  width: 100%;
`;

const Main = styled.main`
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: min(100% - 2 * var(--gutter), 640px);
  margin: 0 auto;
  padding: clamp(32px, 7vh, 80px) 0 clamp(80px, 10vw, 128px);
  text-align: center;
`;

const Hero = styled.header`
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-bottom: 36px;
`;

const TitleWrap = styled.div`
  position: relative;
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
  }
`;

/* the supporter tier in the warm text accent; gradients stay on the allow-list */
const Tier = styled.span`
  color: var(--honey);
`;

const Numeral = styled.span`
  text-transform: none;
`;

const TitleSparkle = styled.span`
  position: absolute;
  top: -0.1em;
  right: -22px;
  display: flex;

  @media (max-width: 600px) {
    display: none;
  }
`;

const Lede = styled(FadeUp)`
  max-width: 46ch;
  margin: 22px 0 0;
  font-family: var(--font-serif-display);
  font-style: italic;
  font-variation-settings: var(--fr-text);
  font-size: clamp(20px, 0.9vw + 16px, 28px);
  font-weight: 360;
  letter-spacing: -0.005em;
  line-height: 1.38;
  color: var(--ink-muted);
`;

const tierPop = keyframes`
  from {
    transform: scale(0.6) rotate(-12deg);
  }
  to {
    transform: none;
  }
`;

const TierIcon = styled(FadeUp)`
  display: flex;
  margin-bottom: 28px;

  img {
    display: block;
    filter: drop-shadow(0 10px 18px var(--glow-honey));
    animation: ${tierPop} var(--dur-petal) var(--ease-petal) both;
  }

  @media (prefers-reduced-motion: reduce) {
    img {
      animation: none;
    }
  }
`;

const spin = keyframes`
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
`;

const Spinner = styled.span`
  display: flex;
  color: var(--rose);
  animation: ${spin} 1s linear infinite;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

const SyncStatus = styled(FadeUp)`
  display: inline-flex;
  align-items: center;
  gap: 10px;
  margin: 0 0 32px;
  padding: 10px 18px;
  border: 1px solid var(--hairline-strong);
  border-radius: var(--r-pill);
  font-family: var(--font-sans);
  font-size: 15px;
  font-weight: 500;
  line-height: 1.3;
  color: var(--ink-muted);
`;

/* A typographic block between hairlines, not a card (spec §7.5) */
const FounderCard = styled(FadeUp)`
  width: 100%;
  margin-bottom: 36px;
  padding: 22px 0;
  border-top: 1px solid var(--hairline);
  border-bottom: 1px solid var(--hairline);
`;

const FounderBadge = styled.p`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin: 0 0 10px;
  font-family: var(--font-serif-display);
  font-style: italic;
  font-variation-settings: var(--fr-sub);
  font-size: clamp(24px, 1vw + 18px, 30px);
  font-weight: 480;
  letter-spacing: -0.012em;
  line-height: 1.15;
  text-transform: lowercase;
  font-variant-numeric: lining-nums;
  color: var(--honey);
`;

const FounderText = styled.p`
  margin: 0;
  font-family: var(--font-sans);
  font-size: 15px;
  line-height: 1.6;
  color: var(--ink-muted);

  strong {
    font-weight: 600;
    color: var(--ink);
  }
`;

// ---- What's next: hairline rows; links carry a nudging → / ↗

const WhatNext = styled.section`
  width: 100%;
  max-width: 540px;
  margin-bottom: 40px;
  text-align: left;
`;

/* H3 recipe on an h2 (spec §3.3) */
const WhatNextTitle = styled(FadeUp)`
  margin: 0 0 12px;
  font-family: var(--font-serif-display);
  font-style: italic;
  font-variation-settings: var(--fr-sub);
  font-size: clamp(24px, 1vw + 18px, 30px);
  font-weight: 480;
  letter-spacing: -0.012em;
  line-height: 1.15;
  text-transform: lowercase;
  color: var(--ink);
`;

const NextList = styled(FadeUpGroup)`
  margin: 0;
  padding: 0;
  list-style: none;
`;

const NextItem = styled.li`
  border-top: 1px solid var(--hairline);

  &:last-child {
    border-bottom: 1px solid var(--hairline);
  }
`;

const NextGlyph = styled.span`
  flex: none;
  margin-left: auto;
  font-family: var(--font-sans);
  font-size: 15px;
  color: var(--ink-faint);
  transition:
    transform var(--dur-hover) var(--ease-silk),
    color var(--dur-micro) var(--ease-silk);
`;

const NextText = styled.span`
  font-family: var(--font-sans);
  font-size: 16px;
  line-height: 1.5;
  color: var(--ink-muted);
  transition: color var(--dur-micro) var(--ease-silk);
`;

const rowStyles = css`
  display: flex;
  align-items: flex-start;
  gap: 14px;
  padding: 14px 2px;
`;

const NextLink = styled(Link)`
  ${rowStyles}
  color: inherit;
  text-decoration: none;

  @media (hover: hover) {
    &:hover ${NextText} {
      color: var(--ink);
    }

    &:hover ${NextGlyph} {
      color: var(--rose);
    }
  }

  /* the glyph nudges the way it points; reduced motion keeps the colour only */
  @media (hover: hover) and (prefers-reduced-motion: no-preference) {
    &:hover ${NextGlyph}[data-glyph="arrow"] {
      transform: translateX(4px);
    }

    &:hover ${NextGlyph}[data-glyph="external"] {
      transform: translate(2px, -2px);
    }
  }
`;

const NextStatic = styled.div`
  ${rowStyles}
`;

const ButtonRow = styled(FadeUp)`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 10px;
`;
