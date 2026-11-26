import { PageFooter } from "@/components/editorial/Colophon";
import type { GetStaticProps } from "next";
import Head from "next/head";
import styled from "styled-components";
import { PageHeader } from "@/components/editorial/PageHeader";
import { FadeUp, FadeUpGroup } from "@/components/motion/FadeUp";
import { SimpleNavbar } from "@/components/navbar/simple";
import { TextLink } from "@/components/ui/TextLink";
import { FEATURES } from "@/constants/features";
import Socials from "@/constants/socials";
import { useVeil, type VeilSettings } from "@/lib/veil-store";

/** Spec §10.2 /consultancy */
const CONSULTANCY_VEIL: Partial<VeilSettings> = {
  intensity: 0.8,
  dimTo: 0.72,
  motion: "live",
  warm: 0.5,
  heroBoost: false,
};

/** The page's first content block follows the PageHeader entrance (spec §5.4) */
const FIRST_BLOCK_DELAY_MS = 420;

/**
 * Consultancy terms & engagement details. Deliberately lightweight — Blake
 * will flesh this page out; the sections below cover the standard shape of a
 * freelance/consultancy agreement so it's presentable in the meantime.
 */
/** 404s while the consultancy switch (constants/features.ts) is off */
export const getStaticProps: GetStaticProps = async () =>
  FEATURES.consultancy ? { props: {} } : { notFound: true };

export default function Consultancy() {
  useVeil(CONSULTANCY_VEIL);

  return (
    <PageWrapper>
      <SimpleNavbar backRoute="/" />

      <PageHeader
        title="the fine print"
        annotation="how freelance work goes"
        lede="I take on a limited number of freelance and contract projects: websites, web apps, mobile apps, bots and games. Here's how an engagement works and the terms that apply."
      />

      <MainContent>
        <Section forwardedAs="section" immediate baseDelay={FIRST_BLOCK_DELAY_MS}>
          <SectionTitle>How it works</SectionTitle>
          <Steps>
            <li>
              <strong>Reach out.</strong> Send through your idea, a brief, or wireframes via the
              form on the homepage (or email{" "}
              <TextLink href={`mailto:${Socials.Email}`}>{Socials.Email}</TextLink>).
            </li>
            <li>
              <strong>Quote.</strong> I'll review and come back with a quote and rough timeline,
              usually within a few days.
            </li>
            <li>
              <strong>Agreement.</strong> We agree on scope, milestones, and payment terms in
              writing before any work begins.
            </li>
            <li>
              <strong>Build.</strong> You get regular progress updates and previews throughout
              the engagement.
            </li>
            <li>
              <strong>Delivery.</strong> Final handover on completion, including deployment and
              source code as agreed.
            </li>
          </Steps>
        </Section>

        <Section forwardedAs="section">
          <SectionTitle>Quotes & payment</SectionTitle>
          <Text>
            Quotes are fixed-price for well-defined scopes, or a day rate for open-ended work.
            Quotes are valid for 30 days. A deposit (typically 30–50%) is required before work
            begins, with the balance due on delivery or at agreed milestones. Invoices are payable
            within 14 days.
          </Text>
        </Section>

        <Section forwardedAs="section">
          <SectionTitle>Scope & revisions</SectionTitle>
          <Text>
            The agreed scope is the source of truth. Reasonable rounds of revision are included
            within scope; changes beyond it are quoted separately before any additional work
            starts, so there are no surprise costs.
          </Text>
        </Section>

        <Section forwardedAs="section">
          <SectionTitle>Intellectual property</SectionTitle>
          <Text>
            On full payment, you own the deliverables built for your project. I retain ownership
            of pre-existing tools, libraries, and general know-how used to build them, licensed to
            you as needed for the deliverables to function. Either of us can showcase the work in
            portfolios unless we agree otherwise.
          </Text>
        </Section>

        <Section forwardedAs="section">
          <SectionTitle>Confidentiality</SectionTitle>
          <Text>
            Anything you share about your idea or business stays confidential before, during
            and after an engagement. I'm happy to sign an NDA where required.
          </Text>
        </Section>

        <Section forwardedAs="section">
          <SectionTitle>Liability & warranty</SectionTitle>
          <Text>
            Deliverables include a reasonable defect-fix period after handover. Liability under
            any engagement is capped at the fees paid for that engagement. Ongoing maintenance and
            support can be arranged separately.
          </Text>
        </Section>

        <FinePrint forwardedAs="p" size="sm">
          These terms are a general summary and don't constitute a contract. The specific terms
          for each engagement are agreed in writing before work begins.
        </FinePrint>
      </MainContent>

      <PageFooter />

      <Head key="consultancy">
        <title>Consultancy | Nevulo</title>
        <meta
          name="description"
          content="Freelance and contract development with Blake (Nevulo): how engagements work, quotes and terms."
        />
        <meta property="og:title" content="Consultancy | Nevulo" />
        <meta
          property="og:description"
          content="Freelance and contract development: websites, web apps, mobile apps, bots and games."
        />
        <meta property="og:url" content="https://nev.so/consultancy" />
        <meta property="og:site_name" content="Nevulo" />
        <meta
          property="og:image"
          content="https://nev.so/api/og?title=Consultancy&subtitle=Let's%20build%20your%20idea"
        />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Consultancy | Nevulo" />
        <meta
          name="twitter:description"
          content="Freelance and contract development: how engagements work."
        />
      </Head>
    </PageWrapper>
  );
}

/* No opaque background: the global lava veil shows through (spec §4.1) */
const PageWrapper = styled.div`
  min-height: 100vh;
  width: 100%;
  display: flex;
  flex-direction: column;
  position: relative;
`;

/* Shares the PageHeader column; prose holds to 64ch inside it */
const MainContent = styled.main`
  flex: 1;
  width: min(100% - 2 * var(--gutter), var(--col-wide));
  margin: 0 auto;
  /* the page footer brings its own gap */

  & > * {
    max-width: var(--col-prose);
  }
`;

const Section = styled(FadeUpGroup)`
  & + & {
    margin-top: clamp(48px, 6vw, 64px);
  }
`;

/* The H3 recipe on the page's h2s (spec §10.2) */
const SectionTitle = styled.h2`
  margin: 0 0 14px;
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

const proseText = `
  font-family: var(--font-sans);
  font-size: 17px;
  line-height: 1.65;
  letter-spacing: -0.003em;
  color: var(--ink-muted);
`;

const Text = styled.p`
  ${proseText}
  margin: 0;
`;

/* Ordered steps, numbered in Fraunces italic in the margin */
const Steps = styled.ol`
  ${proseText}
  counter-reset: step;
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin: 0;
  padding: 0;
  list-style: none;

  li {
    position: relative;
    padding-left: 2.1em;
    counter-increment: step;
  }

  li::before {
    content: counter(step);
    position: absolute;
    left: 0;
    top: -0.06em;
    font-family: var(--font-serif-display);
    font-style: italic;
    font-variation-settings: var(--fr-sub);
    font-size: 1.3em;
    font-weight: 420;
    line-height: 1.3;
    font-variant-numeric: lining-nums;
    color: var(--rose);
  }

  strong {
    font-weight: 600;
    color: var(--ink);
  }
`;

const FinePrint = styled(FadeUp)`
  margin: clamp(48px, 6vw, 64px) 0 0;
  padding-top: 20px;
  border-top: 1px solid var(--hairline);
  font-family: var(--font-sans);
  font-size: 13.5px;
  font-weight: 500;
  line-height: 1.55;
  letter-spacing: 0.005em;
  color: var(--ink-faint);
`;
