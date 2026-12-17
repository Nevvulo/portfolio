import { EmbeddedCheckout, EmbeddedCheckoutProvider } from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js";
import { CornerDownRight, Crown } from "lucide-react";
import Head from "next/head";
import Link from "next/link";
import { type ReactNode, useEffect, useState } from "react";
import styled, { css, keyframes } from "styled-components";
import useSWR from "swr";
import { SupporterBadge } from "@/components/badges/supporter-badge";
import { NevuloLockup } from "@/components/brand/NevuloLockup";
import { Sparkle } from "@/components/decor/Sparkle";
import { PageFooter } from "@/components/editorial/Colophon";
import { SectionHeader } from "@/components/editorial/SectionHeader";
import { DrawOnLine } from "@/components/motion/DrawOn";
import { FadeUp } from "@/components/motion/FadeUp";
import { RiseWords } from "@/components/motion/RiseWords";
import { SimpleNavbar } from "@/components/navbar/simple";
import { SupporterTicket } from "@/components/supporter/SupporterTicket";
import { Button } from "@/components/ui/Button";
import { BadgeType } from "@/constants/badges";
import { useSupporterStatus } from "@/hooks/useSupporterStatus";
import { PLANS } from "@/lib/clerk";
import { useVeil, type VeilSettings } from "@/lib/veil-store";
import { SignedIn, SignedOut } from "@/src/lib/auth";
import type { FounderSpotsResponse } from "../api/founder/spots";

const STRIPE_KEY = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
const stripePromise = STRIPE_KEY ? loadStripe(STRIPE_KEY) : null;

/** Spec §10.2: the warm, generous veil of the support pages */
const SUPPORT_VEIL: Partial<VeilSettings> = {
  intensity: 0.95,
  dimTo: 0.75,
  motion: "live",
  warm: 0.6,
  heroBoost: false,
};

/** The pricing follows the page header's entrance (spec §5.4) */
const FIRST_BLOCK_DELAY_MS = 420;
/** Super Legend II follows the ticket */
const PLAN_STAGGER_MS = 90;

/**
 * True while the page entrance plays (spec §5.4). A block that reveals by then
 * was on screen at load, so it waits its turn behind the header.
 */
function useEntering(): boolean {
  const [entering, setEntering] = useState(true);
  useEffect(() => {
    const timer = window.setTimeout(() => setEntering(false), FIRST_BLOCK_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, []);
  return entering;
}

const fetcher = (url: string) => fetch(url).then((res) => res.json());

// Plan feature definitions with descriptions
const PLAN_FEATURES = {
  [PLANS.SUPER_LEGEND]: [
    {
      title: 'Instant access to "Legend Vault"',
      description: "A collection of resources/downloadables designed to help you",
      isBeta: true,
    },
    {
      title: "Discord supporter role & custom channel",
      description: "Get a special role and access to an exclusive supporter channel",
    },
    {
      title: "Early access to new content",
      description: "Be the first to see music, writing, videos, and more",
    },
    {
      title: "Twitch special access",
      description: "VIP status, featured on stream",
    },
    {
      title: "Priority voting",
    },
    {
      title: "Mention in Credits",
      description: "Your name featured on the credits page",
    },
    {
      title: "Premium features in Nevulo software/games",
      description: "Unlock exclusive features across all Nevulo projects",
    },
  ],
  [PLANS.SUPER_LEGEND_2]: [
    {
      title: "Everything in Super Legend I + additional special access",
      isSpecial: true,
    },
    {
      title: "Extra premium features in Nevulo software/games",
      description: "Cosmetics in games, highest access in software (ie. website & Nevi)",
    },
    {
      title: "Monthly digital legend-loot",
      description: "Exclusive digital content curated by me, delivered monthly",
    },
    {
      title: "Special access to courses & new course builder",
      description: "Learn with exclusive educational content and tools",
      isBeta: true,
    },
    {
      title: "Evolving legendary badge",
    },
    {
      title: "Private lounge, on website & Discord",
      description: "Access to all special channels, hang with other legends",
    },
  ],
} as const;

// Plan display names
const PLAN_META: Record<string, { name: string }> = {
  [PLANS.SUPER_LEGEND]: {
    name: "Super Legend",
  },
  [PLANS.SUPER_LEGEND_2]: {
    name: "Super Legend II",
  },
};

const PLAN_BADGES: Record<string, BadgeType> = {
  [PLANS.SUPER_LEGEND]: BadgeType.SUPER_LEGEND,
  [PLANS.SUPER_LEGEND_2]: BadgeType.SUPER_LEGEND_2,
};

type BillingPeriod = "month" | "annual" | "lifetime";

const BILLING_OPTIONS: readonly { value: BillingPeriod; label: string }[] = [
  { value: "month", label: "Monthly" },
  { value: "annual", label: "Yearly" },
  { value: "lifetime", label: "Lifetime" },
];

function FounderBanner() {
  const { data, error } = useSWR<FounderSpotsResponse>("/api/founder/spots", fetcher, {
    refreshInterval: 30000,
    revalidateOnFocus: true,
  });

  if (!data || error || data.spotsRemaining === 0) {
    return null;
  }

  return (
    <FounderNote size="sm">
      <LimitedTag>limited</LimitedTag>
      <FounderText>
        The first 10 supporters get access to a special <FounderWord>Founder</FounderWord> badge
        with additional content. Subscribe below, only{" "}
        <SpotsCount>{data.spotsRemaining}</SpotsCount>{" "}
        {data.spotsRemaining === 1 ? "spot" : "spots"} left.
      </FounderText>
    </FounderNote>
  );
}

interface PlanCardProps {
  planSlug: string;
  /** The featured tier is printed as the ticket (spec §7.8); others use the surface card */
  featured?: boolean;
  isActive: boolean;
  isOtherPlanActive: boolean;
  monthlyPrice: number;
  annualMonthlyPrice: number | null;
  activePlanPeriod: "month" | "annual" | null;
  onCheckout?: (period: BillingPeriod) => void;
  onManageSubscription?: () => void;
  isCheckoutLoading?: boolean;
}

function PlanCard({
  planSlug,
  featured = false,
  isActive,
  isOtherPlanActive,
  monthlyPrice,
  annualMonthlyPrice,
  activePlanPeriod,
  onCheckout,
  onManageSubscription,
  isCheckoutLoading,
}: PlanCardProps) {
  const meta = PLAN_META[planSlug];
  const features = PLAN_FEATURES[planSlug as keyof typeof PLAN_FEATURES];
  const [billingPeriod, setBillingPeriod] = useState<BillingPeriod>("month");

  if (!meta || !features) return null;

  // Calculate display price
  const hasAnnualOption = annualMonthlyPrice !== null && annualMonthlyPrice > 0;
  const lifetimePrice = planSlug === PLANS.SUPER_LEGEND_2 ? 275 : 149.99;
  const displayPrice =
    billingPeriod === "lifetime"
      ? lifetimePrice
      : billingPeriod === "annual" && hasAnnualOption
        ? annualMonthlyPrice
        : monthlyPrice;

  // Determine if this exact plan+period combo is active
  const isExactPlanActive =
    isActive && activePlanPeriod !== null && activePlanPeriod === billingPeriod;
  const isSwitchingPeriod =
    isActive && activePlanPeriod !== null && activePlanPeriod !== billingPeriod;

  const badgeType = PLAN_BADGES[planSlug] ?? BadgeType.SUPER_LEGEND;
  // One candy pill per viewport: the ticket carries it, the other tier is a ghost
  const actionVariant = featured ? "primary" : "ghost";

  const stub = (
    <>
      <PlanTop>
        <SupporterBadge type={badgeType} size="medium" />
        {isActive && <ActiveTag>Active</ActiveTag>}
      </PlanTop>

      <PlanName $featured={featured}>
        Super Legend{meta.name.includes("II") && <PlanNumeral> II</PlanNumeral>}
      </PlanName>

      <PriceRow>
        <PriceAmount key={billingPeriod}>${displayPrice.toFixed(2)}</PriceAmount>
        <PricePeriod>{billingPeriod === "lifetime" ? " once" : "/month"}</PricePeriod>
      </PriceRow>

      <BillingChips role="radiogroup" aria-label={`${meta.name} billing period`}>
        {BILLING_OPTIONS.map((option) => {
          const checked = billingPeriod === option.value;
          return (
            <BillingChip key={option.value} $checked={checked}>
              <input
                type="radio"
                className="visually-hidden"
                name={`billing-${planSlug}`}
                value={option.value}
                checked={checked}
                onChange={() => setBillingPeriod(option.value)}
              />
              {option.label}
            </BillingChip>
          );
        })}
      </BillingChips>
    </>
  );

  const body = (
    <>
      <Perks>
        {features.map((feature) =>
          "isSpecial" in feature && feature.isSpecial ? (
            <Perk key={feature.title}>
              <IncludesIcon aria-hidden="true">
                <CornerDownRight size={15} />
              </IncludesIcon>
              <div>
                <IncludesTitle>All 7 features from Super Legend I</IncludesTitle>
                <PerkDescription>with increased limits, plus…</PerkDescription>
              </div>
            </Perk>
          ) : (
            <Perk key={feature.title}>
              <PerkBullet>
                {/* honey sparkle bullets are the ticket's signature (spec §7.8) */}
                {featured ? <Sparkle size={10} tone="honey" /> : <PerkDot />}
              </PerkBullet>
              <div>
                <PerkTitle>
                  {feature.title}
                  {"isBeta" in feature && feature.isBeta && <BetaTag>beta</BetaTag>}
                </PerkTitle>
                {"description" in feature && feature.description && (
                  <PerkDescription>{feature.description}</PerkDescription>
                )}
              </div>
            </Perk>
          ),
        )}
      </Perks>

      <PlanAction>
        <SignedIn>
          {isExactPlanActive ? (
            <Button variant="ghost" onClick={onManageSubscription}>
              Manage subscription
            </Button>
          ) : (
            <Button
              variant={actionVariant}
              onClick={() => onCheckout?.(billingPeriod)}
              disabled={isCheckoutLoading}
            >
              {isCheckoutLoading
                ? "Redirecting…"
                : billingPeriod === "lifetime"
                  ? "Buy lifetime"
                  : isOtherPlanActive || isSwitchingPeriod
                    ? "Switch to this plan"
                    : "Subscribe"}
            </Button>
          )}
        </SignedIn>
        <SignedOut>
          <Button variant={actionVariant} href="/auth/sign-in?returnTo=/support">
            Sign in to subscribe
          </Button>
        </SignedOut>
      </PlanAction>
    </>
  );

  if (featured) {
    return <SupporterTicket stub={stub}>{body}</SupporterTicket>;
  }

  return (
    <PlanSurface>
      <SurfaceStub>{stub}</SurfaceStub>
      <SurfaceRule aria-hidden="true" />
      <SurfaceBody>{body}</SurfaceBody>
    </PlanSurface>
  );
}

// Stripe price IDs — loaded from env at build time
const STRIPE_PRICE_MAP: Record<string, Record<string, string>> = {
  [PLANS.SUPER_LEGEND]: {
    month: process.env.NEXT_PUBLIC_STRIPE_PRICE_SL1_MONTHLY ?? "",
    annual: process.env.NEXT_PUBLIC_STRIPE_PRICE_SL1_ANNUAL ?? "",
    lifetime: process.env.NEXT_PUBLIC_STRIPE_PRICE_SL1_LIFETIME ?? "",
  },
  [PLANS.SUPER_LEGEND_2]: {
    month: process.env.NEXT_PUBLIC_STRIPE_PRICE_SL2_MONTHLY ?? "",
    annual: process.env.NEXT_PUBLIC_STRIPE_PRICE_SL2_ANNUAL ?? "",
    lifetime: process.env.NEXT_PUBLIC_STRIPE_PRICE_SL2_LIFETIME ?? "",
  },
};

/** Opens the signed-in user's own Stripe billing portal (the server picks the customer) */
async function openBillingPortal() {
  const res = await fetch("/api/stripe/portal", { method: "POST" });
  const data = await res.json();
  if (data.url) {
    window.location.href = data.url;
  }
}

function CustomPricingTable() {
  const entering = useEntering();
  const [checkoutLoading, setCheckoutLoading] = useState<string | null>(null);
  const [checkoutClientSecret, setCheckoutClientSecret] = useState<string | null>(null);
  const { status } = useSupporterStatus();

  // The live paid plan, for the cards' Active / Manage states
  const activePlan = status?.clerkPlanStatus === "active" ? status.clerkPlan : null;
  const billingPeriod = status?.billing?.period ?? null;
  const activePlanPeriod =
    billingPeriod === "month" || billingPeriod === "annual" ? billingPeriod : null;

  async function handleCheckout(planSlug: string, period: BillingPeriod) {
    const priceId = STRIPE_PRICE_MAP[planSlug]?.[period];
    if (!priceId) return;

    setCheckoutLoading(planSlug);
    try {
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ priceId }),
      });
      const data = await res.json();
      if (data.clientSecret) {
        setCheckoutClientSecret(data.clientSecret);
      } else if (data.usePortal) {
        // Already subscribed: plan / period changes happen in the portal
        await openBillingPortal();
      }
    } finally {
      setCheckoutLoading(null);
    }
  }

  const handleManageSubscription = openBillingPortal;

  // Show embedded checkout when a plan is selected
  if (checkoutClientSecret) {
    return (
      <CheckoutContainer immediate size="sm" blur={false}>
        <BackToPlans>
          <Button
            variant="ghost"
            size="sm"
            sparkle={false}
            onClick={() => setCheckoutClientSecret(null)}
          >
            <span aria-hidden="true">←</span> Back to plans
          </Button>
        </BackToPlans>
        <CheckoutFrame>
          <EmbeddedCheckoutProvider
            stripe={stripePromise}
            options={{ clientSecret: checkoutClientSecret }}
          >
            <EmbeddedCheckout />
          </EmbeddedCheckoutProvider>
        </CheckoutFrame>
      </CheckoutContainer>
    );
  }

  // Back from the checkout, the plans return without waiting on the header
  const ticketDelay = entering ? FIRST_BLOCK_DELAY_MS : 0;

  return (
    <PricingGrid>
      <PlanReveal variant="lift" immediate delay={ticketDelay}>
        <PlanCard
          featured
          planSlug={PLANS.SUPER_LEGEND}
          isActive={activePlan === PLANS.SUPER_LEGEND}
          isOtherPlanActive={!!activePlan && activePlan !== PLANS.SUPER_LEGEND}
          monthlyPrice={4.99}
          annualMonthlyPrice={4.2}
          activePlanPeriod={activePlan === PLANS.SUPER_LEGEND ? activePlanPeriod : null}
          onCheckout={(period) => handleCheckout(PLANS.SUPER_LEGEND, period)}
          onManageSubscription={handleManageSubscription}
          isCheckoutLoading={checkoutLoading === PLANS.SUPER_LEGEND}
        />
      </PlanReveal>
      {/* Beside the ticket it plays straight after it; stacked below the fold on
          narrow screens, it waits until it scrolls in */}
      <PlanReveal variant="lift" delay={ticketDelay + PLAN_STAGGER_MS}>
        <PlanCard
          planSlug={PLANS.SUPER_LEGEND_2}
          isActive={activePlan === PLANS.SUPER_LEGEND_2}
          isOtherPlanActive={!!activePlan && activePlan !== PLANS.SUPER_LEGEND_2}
          monthlyPrice={9.99}
          annualMonthlyPrice={9.08}
          activePlanPeriod={activePlan === PLANS.SUPER_LEGEND_2 ? activePlanPeriod : null}
          onCheckout={(period) => handleCheckout(PLANS.SUPER_LEGEND_2, period)}
          onManageSubscription={handleManageSubscription}
          isCheckoutLoading={checkoutLoading === PLANS.SUPER_LEGEND_2}
        />
      </PlanReveal>
    </PricingGrid>
  );
}

interface SupportRowProps {
  href: string;
  name: string;
  /** Read before the name by assistive tech, e.g. "Support on" */
  srPrefix?: string;
  /** Right-aligned on the name's baseline (handle, domain) */
  meta?: string;
  /** A line of body copy under the name */
  description?: string;
  external?: boolean;
  /** Position in its list; drives the draw-on / FadeUp stagger */
  index: number;
}

/**
 * Typographic link row, after the /info "say hi" platform rows (spec §9.6):
 * a hairline that draws on, then the text (FadeUp sm, +150ms), 50ms apart.
 */
function SupportRow({ href, name, srPrefix, meta, description, external, index }: SupportRowProps) {
  const content: ReactNode = (
    <>
      <RowRule delay={index * 50} />
      <RowText forwardedAs="span" size="sm" delay={150 + index * 50}>
        <RowLine>
          <RowName>
            {srPrefix && <span className="visually-hidden">{srPrefix} </span>}
            {name}
          </RowName>
          {meta && <RowMeta>{meta}</RowMeta>}
          <RowGlyph aria-hidden="true" data-glyph={external ? "external" : "arrow"}>
            {external ? "↗" : "→"}
          </RowGlyph>
        </RowLine>
        {description && <RowDescription>{description}</RowDescription>}
      </RowText>
    </>
  );

  return (
    <li>
      {external ? (
        <RowAnchor href={href} target="_blank" rel="noopener noreferrer">
          {content}
        </RowAnchor>
      ) : (
        <RowLink href={href}>{content}</RowLink>
      )}
    </li>
  );
}

function SubscriberBenefits() {
  const { status, isLoading } = useSupporterStatus();

  // Show benefits if user has supporter status
  const isSupporter =
    !!status &&
    ((!!status.clerkPlan && status.clerkPlanStatus === "active") ||
      !!status.founderNumber ||
      !!status.twitchSubTier ||
      status.discordBooster);
  if (isLoading || !isSupporter) return null;

  const isFounder = status?.founderNumber !== undefined && status?.founderNumber !== null;

  return (
    <SubSection>
      <SectionHeader title="Your Benefits" align="center" />

      {/* Founder Badge Status - only shown to founders */}
      {!isLoading && isFounder && (
        <FounderStatus size="sm">
          <FounderStatusIcon aria-hidden="true">
            <Crown size={20} strokeWidth={1.75} />
          </FounderStatusIcon>
          <div>
            <FounderStatusTitle>Founder #{status.founderNumber}</FounderStatusTitle>
            <FounderStatusDescription>
              You&apos;ve got a special permanent badge &amp; Discord role. Thanks for being an
              early supporter.
            </FounderStatusDescription>
          </div>
        </FounderStatus>
      )}

      {/* Link to /supporter for full benefits */}
      <Rows>
        <SupportRow
          index={0}
          href="/supporter"
          name="View all your perks"
          description="See your full list of benefits including software perks, content access, badges, and more."
        />
      </Rows>
      <RowsEnd delay={50} />
    </SubSection>
  );
}

export default function Support() {
  useVeil(SUPPORT_VEIL);

  return (
    <SupportView>
      <SimpleNavbar backRoute="/" />

      <Main>
        <Intro>
          <IntroTitle>
            <RiseWords
              as="h1"
              words={["support", <IntroLockup key="lockup" size={40} />]}
              label="support nevulo"
              immediate
              delay={80}
            />
          </IntroTitle>
          <IntroLede forwardedAs="p" immediate delay={260}>
            Help me make more good stuff.
          </IntroLede>
          <IntroBody forwardedAs="p" size="sm" immediate delay={340}>
            If you enjoy my content and want to support what I do, consider becoming a{" "}
            <SuperLegend>Super Legend</SuperLegend>.
          </IntroBody>
        </Intro>

        <FounderBanner />

        <CustomPricingTable />

        <LifetimeNote forwardedAs="p" size="sm">
          All plans include full access to Nevi Pro bot features.
        </LifetimeNote>

        <SignedIn>
          <SubscriberBenefits />
        </SignedIn>

        <SubSection>
          <SectionHeader title="Other ways to support" squiggle="Other" align="center" />
          <Rows>
            <SupportRow
              index={0}
              href="https://ko-fi.com/nevulo"
              srPrefix="Support on"
              name="Ko-fi"
              meta="ko-fi.com/nevulo"
              external
            />
            <SupportRow
              index={1}
              href="https://paypal.me/zblakee"
              srPrefix="Donate via"
              name="PayPal"
              meta="paypal.me/zblakee"
              external
            />
          </Rows>
          <RowsEnd delay={100} />
        </SubSection>
      </Main>

      <PageFooter />

      <Head>
        <title>Support | Nevulo</title>
        <meta
          name="description"
          content="Support my work and become a Super Legend! Help me create more content and open source projects."
        />
        <meta property="og:title" content="Support | Nevulo" />
        <meta
          property="og:description"
          content="Support my work and become a Super Legend! Help me create more content and open source projects."
        />
        <meta property="og:url" content="https://nev.so/support" />
        <meta property="og:site_name" content="Nevulo" />
        <meta
          property="og:image"
          content="https://nev.so/api/og?title=Support&subtitle=Become%20a%20Super%20Legend"
        />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Support | Nevulo" />
        <meta name="twitter:description" content="Support my work and become a Super Legend!" />
        <meta
          name="twitter:image"
          content="https://nev.so/api/og?title=Support&subtitle=Become%20a%20Super%20Legend"
        />
      </Head>
    </SupportView>
  );
}

// ============================================
// STYLED COMPONENTS
// ============================================

/* No opaque background: the global lava veil shows through (spec §4.1) */
const SupportView = styled.div`
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  width: 100%;
`;

const Main = styled.main`
  width: min(100% - 2 * var(--gutter), var(--col-wide));
  margin: 0 auto;
  /* the page footer brings its own gap */
`;

// ---- Intro: Fraunces "support" + the lockup (centred, like the homepage section)

const Intro = styled.header`
  display: flex;
  flex-direction: column;
  align-items: center;
  padding-top: clamp(32px, 7vh, 80px);
  margin-bottom: clamp(36px, 5vw, 56px);
  text-align: center;
`;

const IntroTitle = styled.div`
  max-width: 100%;
  margin-top: 4px;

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

/* 0.62x the title, so the lockup reads as the title's second word. Its
   baseline is the skull's box, which hangs below the centred wordmark; the
   nudge stands the wordmark, not the box, on the title's baseline. */
const IntroLockup = styled(NevuloLockup)`
  && {
    font-size: clamp(30px, 3.1vw + 15px, 60px);
    font-style: normal;
    translate: 0 0.137em;
  }
`;

const IntroLede = styled(FadeUp)`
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

const IntroBody = styled(FadeUp)`
  max-width: 48ch;
  margin: 12px 0 0;
  font-family: var(--font-sans);
  font-size: clamp(16px, 0.2vw + 15.3px, 17.5px);
  line-height: 1.65;
  letter-spacing: -0.003em;
  color: var(--ink-muted);
`;

const SuperLegend = styled.span`
  font-weight: 600;
  color: var(--honey);
`;

// ---- Founder banner: a dashed "coupon" line, no box of colour

const FounderNote = styled(FadeUp)`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px 16px;
  max-width: 620px;
  margin: 0 auto clamp(32px, 4vw, 44px);
  padding: 14px 22px;
  border: 1px dashed var(--hairline-strong);
  border-radius: var(--r-lg);

  @media (max-width: 560px) {
    flex-direction: column;
    text-align: center;
  }
`;

const LimitedTag = styled.span`
  flex: none;
  font-family: var(--font-hand);
  font-variation-settings: var(--hand-axes);
  font-weight: 500;
  font-size: 16px;
  line-height: 1.2;
  color: var(--honey);
  rotate: -4deg;
`;

const FounderText = styled.p`
  margin: 0;
  font-family: var(--font-sans);
  font-size: 15px;
  line-height: 1.5;
  color: var(--ink-muted);
`;

const FounderWord = styled.span`
  font-weight: 600;
  color: var(--rose);
`;

const SpotsCount = styled.span`
  font-weight: 600;
  font-variant-numeric: lining-nums tabular-nums;
  color: var(--rose);
`;

// ---- Pricing

const PricingGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 380px));
  justify-content: center;
  justify-items: center;
  align-items: stretch;
  gap: 32px 40px;

  @media (max-width: 820px) {
    grid-template-columns: minmax(0, 380px);
  }
`;

/* Each plan reveals on its own; a one-cell grid stretches the plan to the row height */
const PlanReveal = styled(FadeUp)`
  display: grid;
  justify-items: center;
  width: 100%;
`;

const PlanSurface = styled.div`
  display: flex;
  flex-direction: column;
  width: min(100%, 380px);
  border-radius: var(--r-lg);
  background: var(--surface);
  border: 1px solid var(--surface-border);
  box-shadow: var(--surface-shadow);
  color: var(--ink);
`;

const SurfaceStub = styled.div`
  padding: 28px 28px 26px;
`;

const SurfaceRule = styled.div`
  height: 1px;
  margin: 0 22px;
  background: var(--hairline);
`;

const SurfaceBody = styled.div`
  display: flex;
  flex: 1;
  flex-direction: column;
  padding: 26px 28px 28px;
`;

const PlanTop = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 24px;
  margin-bottom: 14px;
`;

const ActiveTag = styled.span`
  padding: 4px 10px;
  border: 1px solid color-mix(in srgb, var(--rose) 45%, transparent);
  border-radius: var(--r-pill);
  font-family: var(--font-sans);
  font-size: 12px;
  font-weight: 600;
  line-height: 1;
  text-transform: lowercase;
  color: var(--rose);
`;

const PlanName = styled.h2<{ $featured: boolean }>`
  margin: 0;
  font-family: var(--font-serif-display);
  line-height: 1.1;
  text-transform: lowercase;
  color: var(--ink);

  ${(p) =>
    p.$featured
      ? css`
          /* ticket: Fraunces italic 30px */
          font-style: italic;
          font-variation-settings: var(--fr-sub);
          font-size: 30px;
          font-weight: 420;
          letter-spacing: -0.015em;
        `
      : css`
          /* card title: Fraunces roman, SOFT 50 */
          font-style: normal;
          font-variation-settings:
            "opsz" 36,
            "SOFT" 50,
            "WONK" 0;
          font-size: 26px;
          font-weight: 560;
          letter-spacing: -0.012em;
        `}
`;

/* the numeral keeps its case */
const PlanNumeral = styled.span`
  text-transform: none;
  letter-spacing: 0.01em;
`;

const PriceRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 2px 6px;
  margin: 16px 0 20px;
`;

const priceIn = keyframes`
  from {
    opacity: 0;
    transform: translateY(6px);
  }
  to {
    opacity: 1;
    transform: none;
  }
`;

const PriceAmount = styled.span`
  display: inline-block;
  font-family: var(--font-serif-display);
  font-variation-settings: var(--fr-display);
  font-variant-numeric: lining-nums;
  font-size: clamp(52px, 12vw, 72px);
  font-weight: 300;
  letter-spacing: -0.03em;
  line-height: 1;
  color: var(--ink);
  animation: ${priceIn} var(--dur-hover) var(--ease-silk) both;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

const PricePeriod = styled.span`
  font-family: var(--font-sans);
  font-size: 15px;
  color: var(--ink-faint);
`;

/* Billing period: the chip recipe (spec §7.7) over real radios */
const BillingChips = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
`;

const BillingChip = styled.label<{ $checked: boolean }>`
  position: relative;
  display: inline-flex;
  align-items: center;
  height: 34px;
  padding: 0 14px;
  border: 1px solid ${(p) => (p.$checked ? "var(--rose)" : "var(--hairline-strong)")};
  border-radius: var(--r-pill);
  background: ${(p) =>
    p.$checked ? "color-mix(in srgb, var(--rose-fill) 14%, transparent)" : "transparent"};
  font-family: var(--font-sans);
  font-size: 14px;
  font-weight: 500;
  line-height: 1;
  text-transform: lowercase;
  color: ${(p) => (p.$checked ? "var(--ink)" : "var(--ink-muted)")};
  cursor: pointer;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
  transition:
    transform var(--dur-press) var(--ease-silk),
    background-color var(--dur-micro) var(--ease-silk),
    border-color var(--dur-micro) var(--ease-silk),
    color var(--dur-micro) var(--ease-silk);

  @media (hover: hover) {
    &:hover {
      color: var(--ink);
      border-color: ${(p) =>
        p.$checked ? "var(--rose)" : "color-mix(in srgb, var(--rose) 50%, transparent)"};
    }
  }

  &:active {
    transform: scale(0.97);
  }

  &:has(input:focus-visible) {
    outline: 2px solid var(--focus);
    outline-offset: 3px;
  }

  @media (prefers-reduced-motion: reduce) {
    &:active {
      transform: none;
    }
  }
`;

const Perks = styled.ul`
  display: flex;
  flex-direction: column;
  gap: 14px;
  margin: 0;
  padding: 0;
  list-style: none;
`;

const Perk = styled.li`
  display: grid;
  grid-template-columns: 15px minmax(0, 1fr);
  column-gap: 12px;
  align-items: start;
`;

const PerkBullet = styled.span`
  display: flex;
  justify-content: center;
  /* centres the 10px sparkle on the first 15px line */
  padding-top: 6px;
`;

/* the surface card's quiet bullet */
const PerkDot = styled.span`
  width: 4px;
  height: 4px;
  margin-top: 3px;
  border-radius: 50%;
  background: var(--ink-faint);
`;

const IncludesIcon = styled.span`
  display: flex;
  justify-content: center;
  padding-top: 3px;
  color: var(--ink-faint);
`;

const PerkTitle = styled.span`
  display: block;
  font-family: var(--font-sans);
  font-size: 15px;
  font-weight: 500;
  line-height: 1.45;
  letter-spacing: -0.003em;
  color: var(--ink-muted);
`;

const IncludesTitle = styled(PerkTitle)`
  font-weight: 600;
  color: var(--ink);
`;

const PerkDescription = styled.span`
  display: block;
  margin-top: 2px;
  font-family: var(--font-sans);
  font-size: 13.5px;
  line-height: 1.45;
  color: var(--ink-faint);
`;

const BetaTag = styled.span`
  display: inline-block;
  margin-left: 8px;
  font-family: var(--font-hand);
  font-variation-settings: var(--hand-axes);
  font-weight: 500;
  font-size: 13.5px;
  line-height: 1;
  color: var(--honey);
  rotate: -4deg;
`;

const PlanAction = styled.div`
  margin-top: auto;
  padding-top: 28px;

  & > * {
    width: 100%;
  }
`;

// ---- Embedded checkout

const CheckoutContainer = styled(FadeUp)`
  width: 100%;
  max-width: 600px;
  margin: 0 auto;
`;

const BackToPlans = styled.div`
  margin-bottom: 20px;
`;

const CheckoutFrame = styled.div`
  overflow: hidden;
  border: 1px solid var(--surface-border);
  border-radius: var(--r-lg);
`;

const LifetimeNote = styled(FadeUp)`
  max-width: 48ch;
  margin: 28px auto 0;
  font-family: var(--font-sans);
  font-size: 13.5px;
  font-weight: 500;
  line-height: 1.45;
  letter-spacing: 0.005em;
  text-align: center;
  color: var(--ink-faint);
`;

// ---- Lower sections: typographic rows, no boxes

const SubSection = styled.section`
  width: 100%;
  max-width: 760px;
  margin: var(--section-gap) auto 0;
`;

const Rows = styled.ul`
  margin: 0;
  padding: 0;
  list-style: none;
`;

const RowRule = styled(DrawOnLine)`
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 1px;
  background: var(--hairline);
`;

const RowsEnd = styled(DrawOnLine)`
  height: 1px;
  background: var(--hairline);
`;

const RowName = styled.span`
  display: inline-block;
  font-family: var(--font-serif-display);
  font-variation-settings: var(--fr-title);
  font-size: clamp(32px, 4vw, 48px);
  font-weight: 340;
  letter-spacing: -0.02em;
  line-height: 1.05;
  text-transform: lowercase;
  color: var(--ink);
  transition:
    transform var(--dur-hover) var(--ease-silk),
    color var(--dur-micro) var(--ease-silk);
`;

const RowMeta = styled.span`
  margin-left: auto;
  font-family: var(--font-sans);
  font-size: 15px;
  line-height: 1.45;
  color: var(--ink-faint);
`;

const RowGlyph = styled.span`
  display: inline-block;
  flex: none;
  width: 1em;
  font-family: var(--font-sans);
  font-size: 15px;
  color: var(--rose);
  transition:
    opacity var(--dur-micro) var(--ease-silk),
    transform var(--dur-hover) var(--ease-silk);

  @media (hover: hover) {
    opacity: 0;
  }
`;

const RowText = styled(FadeUp)`
  display: block;
`;

const RowLine = styled.span`
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 4px 16px;
`;

const RowDescription = styled.span`
  display: block;
  max-width: 52ch;
  margin-top: 8px;
  font-family: var(--font-sans);
  font-size: 15px;
  line-height: 1.55;
  color: var(--ink-faint);
`;

const rowLinkStyles = css`
  position: relative;
  display: block;
  padding: 22px 0;
  color: inherit;
  text-decoration: none;
  -webkit-tap-highlight-color: transparent;

  @media (hover: hover) {
    &:hover ${RowName} {
      color: var(--rose);
    }

    &:hover ${RowGlyph} {
      opacity: 1;
    }
  }

  /* the name slides and the glyph nudges the way it points; reduced motion keeps the colour only */
  @media (hover: hover) and (prefers-reduced-motion: no-preference) {
    &:hover ${RowName} {
      transform: translateX(8px);
    }

    &:hover ${RowGlyph}[data-glyph="arrow"] {
      transform: translateX(4px);
    }

    &:hover ${RowGlyph}[data-glyph="external"] {
      transform: translate(2px, -2px);
    }
  }

  &:focus-visible ${RowName} {
    color: var(--rose);
  }

  &:focus-visible ${RowGlyph} {
    opacity: 1;
  }
`;

const RowAnchor = styled.a`
  ${rowLinkStyles}
`;

const RowLink = styled(Link)`
  ${rowLinkStyles}
`;

// ---- Founder status (signed-in founders only): a typographic block, not a card
// (spec §7.5). The "view all your perks" row's hairline closes it below.

const FounderStatus = styled(FadeUp)`
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 22px 0;
  border-top: 1px solid var(--hairline);
`;

const FounderStatusIcon = styled.span`
  display: flex;
  flex: none;
  color: var(--honey);
`;

/* H3 recipe (spec §3.3), in the supporter accent */
const FounderStatusTitle = styled.h3`
  margin: 0 0 4px;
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

const FounderStatusDescription = styled.p`
  margin: 0;
  font-family: var(--font-sans);
  font-size: 15px;
  line-height: 1.5;
  color: var(--ink-muted);
`;
