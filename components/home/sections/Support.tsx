"use client";

import styled from "styled-components";
import { SUPER_LEGEND_SKULL } from "@/components/badges/supporter-badge";
import { NevuloLockup } from "@/components/brand/NevuloLockup";
import { Sparkle } from "@/components/decor/Sparkle";
import { ledeType } from "@/components/editorial/SectionHeader";
import { FadeUp } from "@/components/motion/FadeUp";
import { SupporterTicket } from "@/components/supporter/SupporterTicket";
import { Button } from "@/components/ui/Button";
import { BadgeType } from "@/constants/badges";
import { HomeSection, WideColumn } from "./layout";

const PERKS = [
  "Exclusive Discord role & channels",
  "Vault access: downloads & resources",
  "Early access to games & content",
  "Special badge on your profile",
];

/**
 * Support (structure C, centred, spec §8): "support" + the nevulo lockup, then
 * the supporter tier as the shared ticket (§7.8). The whole ticket opens
 * /support: its quiet "become a legend" link stretches over it.
 */
export function Support() {
  return (
    <HomeSection>
      <WideColumn>
        <Header>
          <Title forwardedAs="h2" variant="bloom">
            <span>support</span>
            <TitleLockup size={48} />
          </Title>
          <Lede forwardedAs="p" delay={80}>
            A few dollars a month gets you perks and early access, and keeps me making things.
          </Lede>
        </Header>

        <FadeUp variant="lift" delay={160}>
          <Ticket
            stub={
              <Stub>
                <TierSkull
                  src={SUPER_LEGEND_SKULL[BadgeType.SUPER_LEGEND]}
                  alt=""
                  width={56}
                  height={56}
                />
                <TierName>super legend</TierName>
                <Price>
                  $4.99<Per>/mo</Per>
                </Price>
              </Stub>
            }
          >
            <Perks>
              {PERKS.map((perk) => (
                <li key={perk}>
                  <Sparkle size={10} tone="honey" />
                  <span>{perk}</span>
                </li>
              ))}
            </Perks>
            <TicketAction>
              <Button variant="quiet" href="/support">
                become a legend
              </Button>
            </TicketAction>
          </Ticket>
        </FadeUp>
      </WideColumn>
    </HomeSection>
  );
}

// ---------------------------------------------------------------------------
// Header (centred structure C)
// ---------------------------------------------------------------------------

const Header = styled.header`
  display: flex;
  flex-direction: column;
  align-items: center;
  margin: 0 0 48px;
  text-align: center;
`;

const Title = styled(FadeUp)`
  display: flex;
  flex-wrap: wrap;
  /* the lockup's wordmark stands on the same baseline as "support" */
  align-items: baseline;
  justify-content: center;
  gap: 0.18em 0.32em;
  margin: 0;
  font-family: var(--font-serif-display);
  font-style: italic;
  font-variation-settings: var(--fr-title);
  font-size: clamp(42px, 4.4vw + 18px, 84px);
  font-weight: 360;
  letter-spacing: -0.025em;
  line-height: 0.98;
  text-transform: lowercase;
  color: var(--ink);
`;

/** The lockup at 0.62× the title size. A flex row's baseline is its first
    item's bottom (the skull's box), which hangs below the centred wordmark by
    half their height difference; the nudge puts the wordmark's feet, not the
    skull's box, on the title's baseline. */
const TitleLockup = styled(NevuloLockup)`
  && {
    font-size: 0.62em;
    font-style: normal;
    translate: 0 0.137em;
  }
`;

const Lede = styled(FadeUp)`
  max-width: 44ch;
  margin: 20px 0 0;
  ${ledeType}
  text-wrap: balance;
`;

// ---------------------------------------------------------------------------
// The ticket (spec §7.8)
// ---------------------------------------------------------------------------

/** Centred in the column; no Magnetize — the ticket has its own lift */
const Ticket = styled(SupporterTicket)`
  margin: 0 auto;

  /* The keyboard focus ring wraps the whole ticket (the link's hit area). It
     is drawn on this unmasked wrapper: the shell's notch mask would clip a
     ring drawn outside it. */
  &:has(a:focus-visible) {
    outline: 2px solid var(--focus);
    outline-offset: 4px;
  }
`;

const Stub = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  text-align: center;
`;

/** The tier's skull, on its own (no plate) */
const TierSkull = styled.img`
  display: block;
  width: 56px;
  height: 56px;
  filter: drop-shadow(0 6px 14px rgba(243, 173, 56, 0.28));
`;

const TierName = styled.p`
  margin: 6px 0 0;
  font-family: var(--font-serif-display);
  font-style: italic;
  font-variation-settings: var(--fr-sub);
  font-size: 30px;
  font-weight: 420;
  letter-spacing: -0.015em;
  line-height: 1.1;
  color: var(--ink);
`;

/* Price numerals (spec §3.3) */
const Price = styled.p`
  margin: 4px 0 0;
  font-family: var(--font-serif-display);
  font-variation-settings: var(--fr-display);
  font-variant-numeric: lining-nums;
  font-size: 72px;
  font-weight: 300;
  letter-spacing: -0.03em;
  line-height: 1;
  color: var(--ink);
`;

const Per = styled.span`
  margin-left: 4px;
  font-family: var(--font-sans);
  font-variation-settings: normal;
  font-size: 15px;
  font-weight: 500;
  letter-spacing: 0;
  color: var(--ink-faint);
`;

const Perks = styled.ul`
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin: 0;
  padding: 0;
  list-style: none;

  li {
    display: flex;
    align-items: baseline;
    gap: 10px;
    font-family: var(--font-sans);
    font-size: 15px;
    line-height: 1.45;
    color: var(--ink-muted);
  }

  [data-sparkle] {
    translate: 0 1px;
  }
`;

/**
 * The quiet CTA, its hit area stretched over the whole ticket (the link's
 * ::before fills the ticket shell, the nearest positioned box), so hovering
 * anywhere on the ticket also plays the link's sweep and arrow nudge.
 *
 * The link never takes a transform, not even Button's press scale: a
 * transformed link becomes the containing block of its own ::before, which
 * would shrink the overlay to the label mid-click and swallow the navigation.
 */
const TicketAction = styled.div`
  margin-top: 18px;

  & > a,
  & > a:active {
    position: static;
    transform: none;
  }

  & > a::before {
    content: "";
    position: absolute;
    inset: 0;
    z-index: 1;
    border-radius: var(--r-xl);
  }

  /* the ticket wears the focus ring (see Ticket above), not the label */
  & > a:focus-visible {
    outline: none;
  }
`;
