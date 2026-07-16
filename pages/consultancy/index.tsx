import Head from "next/head";
import styled from "styled-components";
import { GrainOverlay } from "../../components/backgrounds/GrainOverlay";
import { SimpleNavbar } from "../../components/navbar/simple";
import Socials from "../../constants/socials";

/**
 * Consultancy terms & engagement details. Deliberately lightweight — Blake
 * will flesh this page out; the sections below cover the standard shape of a
 * freelance/consultancy agreement so it's presentable in the meantime.
 */
export default function Consultancy() {
  return (
    <PageWrapper>
      <Background aria-hidden="true" />
      <GrainOverlay />
      <SimpleNavbar backRoute="/" />

      <MainContent>
        <Kicker>FREELANCE & CONTRACT WORK</Kicker>
        <PageHeading>consultancy</PageHeading>
        <Lead>
          I take on a limited number of freelance and contract projects — websites, web apps,
          mobile apps, bots, and games. Here's how an engagement works, and the terms that apply
          to consultancy work.
        </Lead>

        <Section>
          <SectionTitle>How it works</SectionTitle>
          <List>
            <li>
              <strong>Reach out.</strong> Send through your idea, a brief, or wireframes via the
              form on the homepage (or email{" "}
              <InlineLink href={`mailto:${Socials.Email}`}>{Socials.Email}</InlineLink>).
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
          </List>
        </Section>

        <Section>
          <SectionTitle>Quotes & payment</SectionTitle>
          <Text>
            Quotes are fixed-price for well-defined scopes, or a day rate for open-ended work.
            Quotes are valid for 30 days. A deposit (typically 30–50%) is required before work
            begins, with the balance due on delivery or at agreed milestones. Invoices are payable
            within 14 days.
          </Text>
        </Section>

        <Section>
          <SectionTitle>Scope & revisions</SectionTitle>
          <Text>
            The agreed scope is the source of truth. Reasonable rounds of revision are included
            within scope; changes beyond it are quoted separately before any additional work
            starts — no surprise costs.
          </Text>
        </Section>

        <Section>
          <SectionTitle>Intellectual property</SectionTitle>
          <Text>
            On full payment, you own the deliverables built for your project. I retain ownership
            of pre-existing tools, libraries, and general know-how used to build them, licensed to
            you as needed for the deliverables to function. Either of us can showcase the work in
            portfolios unless we agree otherwise.
          </Text>
        </Section>

        <Section>
          <SectionTitle>Confidentiality</SectionTitle>
          <Text>
            Anything you share about your idea or business stays confidential — before, during,
            and after an engagement. Happy to sign an NDA where required.
          </Text>
        </Section>

        <Section>
          <SectionTitle>Liability & warranty</SectionTitle>
          <Text>
            Deliverables include a reasonable defect-fix period after handover. Liability under
            any engagement is capped at the fees paid for that engagement. Ongoing maintenance and
            support can be arranged separately.
          </Text>
        </Section>

        <FinePrint>
          These terms are a general summary and don't constitute a contract — the specific terms
          for each engagement are agreed in writing before work begins. This page will be expanded
          with full terms soon.
        </FinePrint>
      </MainContent>

      <Head key="consultancy">
        <title>nevulo - Consultancy</title>
        <meta
          name="description"
          content="Freelance and contract development with Blake (Nevulo) — how engagements work, quotes, and terms."
        />
        <meta property="og:title" content="nevulo - Consultancy" />
        <meta
          property="og:description"
          content="Freelance and contract development — websites, web apps, mobile apps, bots, and games."
        />
        <meta property="og:url" content="https://nev.so/consultancy" />
        <meta property="og:site_name" content="nevulo" />
        <meta
          property="og:image"
          content="https://nev.so/api/og?title=Consultancy&subtitle=Let's%20build%20your%20idea"
        />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="nevulo - Consultancy" />
        <meta
          name="twitter:description"
          content="Freelance and contract development — how engagements work."
        />
      </Head>
    </PageWrapper>
  );
}

const PageWrapper = styled.div`
  min-height: 100vh;
  width: 100%;
  display: flex;
  flex-direction: column;
  position: relative;
`;

/* Same baked noise-gradient background family as the homepage/info page */
const Background = styled.div`
  position: fixed;
  inset: 0;
  z-index: -1;
  background-color: ${(props) => props.theme.background};
  background-image: ${(props) =>
    props.theme.background === "#fff"
      ? `radial-gradient(60vmax 46vmax at 16% -12%, rgba(79, 77, 193, 0.07), transparent 60%),
         radial-gradient(50vmax 40vmax at 92% 108%, rgba(144, 116, 242, 0.05), transparent 60%)`
      : `url('/speckle.png'),
         radial-gradient(64vmax 48vmax at 14% -14%, rgba(79, 77, 193, 0.13), transparent 58%),
         radial-gradient(56vmax 44vmax at 90% 112%, rgba(70, 48, 140, 0.17), transparent 58%),
         radial-gradient(80vmax 55vmax at 50% 120%, rgba(20, 14, 42, 0.5), transparent 70%)`};
  background-repeat: ${(props) =>
    props.theme.background === "#fff"
      ? "no-repeat, no-repeat"
      : "repeat, no-repeat, no-repeat, no-repeat"};
  background-size: ${(props) =>
    props.theme.background === "#fff" ? "auto, auto" : "320px 320px, auto, auto, auto"};
  transform: translateZ(0);
`;

const MainContent = styled.main`
  flex: 1;
  width: 100%;
  max-width: 760px;
  margin: 0 auto;
  padding: 2rem 1.5rem 5rem;

  @media (max-width: 768px) {
    padding: 1.5rem 1rem 3rem;
  }
`;

const Kicker = styled.span`
  display: block;
  font-family: var(--font-mono);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 2px;
  color: ${(props) => props.theme.contrast}45;
  margin: 1.5rem 0 0.4rem;
`;

const PageHeading = styled.h1`
  font-family: var(--font-display);
  font-weight: 400;
  font-size: clamp(30px, 5vw, 44px);
  color: ${(props) => props.theme.contrast};
  letter-spacing: -1px;
  margin: 0 0 1rem 0;
  font-variation-settings: "BLED" 0, "SCAN" 0;
`;

const Lead = styled.p`
  font-family: var(--font-serif-display);
  font-style: italic;
  font-size: 1.15rem;
  line-height: 1.6;
  color: ${(props) => props.theme.contrast}85;
  margin: 0 0 2.5rem 0;
`;

const Section = styled.section`
  margin-bottom: 2.25rem;
`;

const SectionTitle = styled.h2`
  font-family: var(--font-sans);
  font-size: 1.05rem;
  font-weight: 700;
  color: ${(props) => props.theme.contrast};
  margin: 0 0 0.6rem 0;
`;

const Text = styled.p`
  font-family: var(--font-sans);
  font-size: 0.9375rem;
  line-height: 1.75;
  color: ${(props) => props.theme.contrast}80;
  margin: 0;
`;

const List = styled.ol`
  font-family: var(--font-sans);
  font-size: 0.9375rem;
  line-height: 1.75;
  color: ${(props) => props.theme.contrast}80;
  margin: 0;
  padding-left: 1.25rem;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;

  strong {
    color: ${(props) => props.theme.contrast};
    font-weight: 600;
  }
`;

const InlineLink = styled.a`
  color: #9074f2;
  text-decoration: none;

  &:hover {
    text-decoration: underline;
  }
`;

const FinePrint = styled.p`
  font-family: var(--font-sans);
  font-size: 0.8125rem;
  line-height: 1.6;
  color: ${(props) => props.theme.contrast}50;
  border-top: 1px solid ${(props) => props.theme.contrast}12;
  padding-top: 1.25rem;
  margin: 1rem 0 0;
`;
