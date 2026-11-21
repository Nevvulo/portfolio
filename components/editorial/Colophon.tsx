"use client";

import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import {
  faGithub,
  faLinkedin,
  faMastodon,
  faTwitch,
  faYoutube,
} from "@fortawesome/free-brands-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Link from "next/link";
import styled from "styled-components";
import { NevuloLockup } from "@/components/brand/NevuloLockup";
import { Divider } from "@/components/decor/Divider";
import { FadeUp } from "@/components/motion/FadeUp";
import Socials from "@/constants/socials";

const SOCIALS: Array<{ label: string; href: string; icon: IconDefinition }> = [
  { label: "GitHub", href: Socials.GitHub, icon: faGithub },
  { label: "LinkedIn", href: Socials.LinkedIn, icon: faLinkedin },
  { label: "Twitch", href: Socials.Twitch, icon: faTwitch },
  { label: "YouTube", href: Socials.YouTube, icon: faYoutube },
  { label: "Mastodon", href: Socials.Mastodon, icon: faMastodon },
];

/** The small print every page should be one click from */
const SMALL_PRINT = [
  { label: "credits", href: "/credits" },
  { label: "ai disclosure", href: "/ai-disclosure" },
  { label: "privacy", href: "/privacy" },
  { label: "terms", href: "/terms" },
] as const;

/**
 * The quiet sign-off at the foot of every page (spec §8): a Divider, then the
 * lockup, a one-line credit and the socials, with the small-print links
 * beneath. Stacks and centres on mobile. Pages mount it through `PageFooter`,
 * which adds the standard gap above it.
 */
export function Colophon() {
  return (
    <Root>
      <Divider />
      <Row size="sm">
        <Brand>
          <NevuloLockup size={14} href="/" />
        </Brand>
        <Credit>made in melbourne by blake</Credit>
        <Meta>
          <SocialList>
            {SOCIALS.map((social) => (
              <li key={social.label}>
                <SocialLink
                  href={social.href}
                  target="_blank"
                  rel="me noreferrer"
                  aria-label={social.label}
                >
                  <FontAwesomeIcon icon={social.icon} aria-hidden="true" />
                </SocialLink>
              </li>
            ))}
          </SocialList>
          <Copyright>© 2026</Copyright>
        </Meta>
      </Row>
      <SmallPrint aria-label="Site information">
        {SMALL_PRINT.map((item) => (
          <Link key={item.href} href={item.href}>
            {item.label}
          </Link>
        ))}
      </SmallPrint>
    </Root>
  );
}

/** The colophon with the standard breathing room above it, for page ends */
export function PageFooter() {
  return (
    <FooterSlot>
      <Colophon />
    </FooterSlot>
  );
}

/* Full width whatever the parent's layout (a centring flex column would
   otherwise shrink-wrap it and squeeze the row) */
const FooterSlot = styled.div`
  width: 100%;
  margin-top: clamp(72px, 9vw, 120px);
`;

const SmallPrint = styled.nav`
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 6px 20px;
  margin-top: 22px;
  font-family: var(--font-sans);
  font-size: 13px;
  font-weight: 500;

  a {
    color: var(--ink-faint);
    text-decoration: none;
    transition: color var(--dur-micro) var(--ease-silk);
  }

  @media (hover: hover) {
    a:hover {
      color: var(--ink);
    }
  }

  a:focus-visible {
    outline: 2px solid var(--focus);
    outline-offset: 3px;
    border-radius: var(--r-sm);
  }
`;

const Root = styled.footer`
  width: min(100% - 2 * var(--gutter), var(--col-wide));
  margin: 0 auto;
  padding: 0 0 40px;
`;

const Row = styled(FadeUp)`
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  gap: 16px 24px;
  margin-top: 28px;

  @media (max-width: 700px) {
    grid-template-columns: 1fr;
    justify-items: center;
    text-align: center;
    gap: 14px;
  }
`;

const Brand = styled.div`
  justify-self: start;

  @media (max-width: 700px) {
    justify-self: center;
  }
`;

const Credit = styled.p`
  margin: 0;
  font-family: var(--font-serif-display);
  font-style: italic;
  font-variation-settings: var(--fr-text);
  font-size: 15px;
  font-weight: 400;
  line-height: 1.4;
  color: var(--ink-muted);
  white-space: nowrap;
`;

const Meta = styled.div`
  justify-self: end;
  display: flex;
  align-items: center;
  gap: 18px;

  @media (max-width: 700px) {
    justify-self: center;
    flex-direction: column;
    gap: 12px;
  }
`;

const SocialList = styled.ul`
  display: flex;
  align-items: center;
  gap: 14px;
  margin: 0;
  padding: 0;
  list-style: none;
`;

const SocialLink = styled.a`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  margin: -5px;
  border-radius: var(--r-pill);
  color: var(--ink-faint);
  transition: color var(--dur-micro) var(--ease-silk);

  svg {
    display: block;
    width: 18px;
    height: 18px;
  }

  @media (hover: hover) {
    &:hover {
      color: var(--rose);
    }
  }
`;

const Copyright = styled.p`
  margin: 0;
  font-family: var(--font-sans);
  font-size: 13.5px;
  font-weight: 500;
  letter-spacing: 0.005em;
  font-variant-numeric: tabular-nums;
  color: var(--ink-faint);
  white-space: nowrap;
`;
