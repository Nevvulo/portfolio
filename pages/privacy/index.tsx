import { PageFooter } from "@/components/editorial/Colophon";
import Head from "next/head";
import { type ReactNode, useEffect, useState } from "react";
import styled from "styled-components";
import { TopNavView } from "../../components/layout/topnav";
import { SimpleNavbar } from "../../components/navbar/simple";
import { FadeUp, FadeUpGroup } from "@/components/motion/FadeUp";
import { TextLink } from "@/components/ui/TextLink";
import { STAGGER } from "@/constants/motion";
import { useVeil } from "@/lib/veil-store";

/** The first content block follows the PageHeader entrance (spec §5.4) */
const FIRST_BLOCK_DELAY_MS = 420;
/** Blocks in a typical section (title and two paragraphs), for queueing the next one */
const SECTION_STEPS = 3;

export default function Privacy() {
  useVeil({ intensity: 0.4, dimTo: 1, motion: "still", warm: 0, heroBoost: false });

  return (
    <TopNavView>
      <SimpleNavbar title="Privacy Policy" />

      <Container>
        <FadeUp size="sm" immediate delay={FIRST_BLOCK_DELAY_MS}>
          <LastUpdated>Last updated: December 2024</LastUpdated>
        </FadeUp>

        <Section index={0}>
          <SectionTitle>1. Introduction</SectionTitle>
          <Paragraph>
            This Privacy Policy explains how Blake (&quot;Nevulo&quot;, &quot;I&quot;,
            &quot;me&quot;, or &quot;my&quot;) collects, uses, and protects your personal
            information when you use nev.so and its associated services, including the Nevulounge
            community platform.
          </Paragraph>
          <Paragraph>
            I am an individual operator based in Melbourne, Victoria, Australia. By using this
            website, you consent to the practices described in this policy.
          </Paragraph>
        </Section>

        <Section index={1}>
          <SectionTitle>2. Information I Collect</SectionTitle>

          <SubSection>
            <SubTitle>Account Information</SubTitle>
            <Paragraph>When you create an account, I collect:</Paragraph>
            <List>
              <ListItem>Email address</ListItem>
              <ListItem>Display name</ListItem>
              <ListItem>Profile picture (if provided)</ListItem>
              <ListItem>Account preferences and settings</ListItem>
            </List>
          </SubSection>

          <SubSection>
            <SubTitle>Connected Accounts</SubTitle>
            <Paragraph>If you connect third-party accounts, I receive:</Paragraph>
            <List>
              <ListItem>
                <strong>Discord:</strong> User ID, username, avatar, server roles, and booster
                status
              </ListItem>
              <ListItem>
                <strong>Twitch:</strong> User ID, username, and subscription tier (if applicable)
              </ListItem>
              <ListItem>
                <strong>Google:</strong> Email address and profile information
              </ListItem>
            </List>
          </SubSection>

          <SubSection>
            <SubTitle>User-Generated Content</SubTitle>
            <Paragraph>When using the Nevulounge, I collect:</Paragraph>
            <List>
              <ListItem>Chat messages and their content</ListItem>
              <ListItem>Profile bio and banner images</ListItem>
              <ListItem>Presence information (online status, last seen)</ListItem>
              <ListItem>Notification preferences</ListItem>
            </List>
          </SubSection>

          <SubSection>
            <SubTitle>Payment Information</SubTitle>
            <Paragraph>
              If you become a supporter, payment processing is handled by Stripe through Clerk. I do
              not directly store your credit card details. I receive confirmation of your
              subscription status and billing history.
            </Paragraph>
          </SubSection>

          <SubSection>
            <SubTitle>Automatically Collected Information</SubTitle>
            <List>
              <ListItem>Basic analytics data via Vercel Analytics (page views, referrer)</ListItem>
              <ListItem>Performance metrics via Vercel Speed Insights</ListItem>
              <ListItem>Device type and browser information</ListItem>
            </List>
          </SubSection>
        </Section>

        <Section index={2}>
          <SectionTitle>3. How I Use Your Information</SectionTitle>
          <Paragraph>I use your information to:</Paragraph>
          <List>
            <ListItem>Provide and maintain the services</ListItem>
            <ListItem>Authenticate your identity and manage your account</ListItem>
            <ListItem>Process supporter subscriptions and provide tier-based access</ListItem>
            <ListItem>Sync supporter status across Discord and Twitch</ListItem>
            <ListItem>Display your profile and messages in the Nevulounge</ListItem>
            <ListItem>Send service-related notifications (if enabled)</ListItem>
            <ListItem>Moderate content and enforce community guidelines</ListItem>
            <ListItem>Improve the website and services</ListItem>
            <ListItem>Respond to your inquiries and support requests</ListItem>
          </List>
        </Section>

        <Section index={3}>
          <SectionTitle>4. Third-Party Services</SectionTitle>
          <Paragraph>I use the following third-party services to operate this website:</Paragraph>
          <List>
            <ListItem>
              <strong>Clerk</strong>: Authentication and user management (
              <TextLink href="https://clerk.com/privacy" target="_blank" rel="noopener noreferrer">
                Privacy Policy
              </TextLink>
              )
            </ListItem>
            <ListItem>
              <strong>Convex</strong>: Real-time database for Nevulounge (
              <TextLink
                href="https://www.convex.dev/legal/privacy"
                target="_blank"
                rel="noopener noreferrer"
              >
                Privacy Policy
              </TextLink>
              )
            </ListItem>
            <ListItem>
              <strong>Upstash</strong>: Redis caching for performance (
              <TextLink
                href="https://upstash.com/privacy"
                target="_blank"
                rel="noopener noreferrer"
              >
                Privacy Policy
              </TextLink>
              )
            </ListItem>
            <ListItem>
              <strong>Vercel</strong>: Hosting and analytics (
              <TextLink
                href="https://vercel.com/legal/privacy-policy"
                target="_blank"
                rel="noopener noreferrer"
              >
                Privacy Policy
              </TextLink>
              )
            </ListItem>
            <ListItem>
              <strong>Stripe</strong>: Payment processing (
              <TextLink href="https://stripe.com/privacy" target="_blank" rel="noopener noreferrer">
                Privacy Policy
              </TextLink>
              )
            </ListItem>
            <ListItem>
              <strong>Discord API</strong>: Account linking and role sync (
              <TextLink
                href="https://discord.com/privacy"
                target="_blank"
                rel="noopener noreferrer"
              >
                Privacy Policy
              </TextLink>
              )
            </ListItem>
            <ListItem>
              <strong>Twitch API</strong>: Subscription detection (
              <TextLink
                href="https://www.twitch.tv/p/legal/privacy-notice/"
                target="_blank"
                rel="noopener noreferrer"
              >
                Privacy Policy
              </TextLink>
              )
            </ListItem>
          </List>
          <Paragraph>
            These services have their own privacy policies governing their use of your data. I
            encourage you to review them.
          </Paragraph>
        </Section>

        <Section index={4}>
          <SectionTitle>5. Data Retention</SectionTitle>
          <Paragraph>
            I retain your personal information for as long as your account is active or as needed to
            provide services. Specifically:
          </Paragraph>
          <List>
            <ListItem>
              <strong>Account data:</strong> Retained until you request account deletion
            </ListItem>
            <ListItem>
              <strong>Chat messages:</strong> Retained indefinitely for community history and
              moderation purposes
            </ListItem>
            <ListItem>
              <strong>Analytics data:</strong> Retained according to Vercel&apos;s retention
              policies
            </ListItem>
            <ListItem>
              <strong>Cached data:</strong> Automatically expires after 7 days
            </ListItem>
          </List>
          <Paragraph>
            Upon account deletion, your profile information will be removed, but chat messages may
            be retained in an anonymised form.
          </Paragraph>
        </Section>

        <Section index={5}>
          <SectionTitle>6. Your Rights</SectionTitle>
          <Paragraph>
            Under the Australian Privacy Act 1988 and general privacy principles, you have the right
            to:
          </Paragraph>
          <List>
            <ListItem>
              <strong>Access:</strong> Request a copy of the personal information I hold about you
            </ListItem>
            <ListItem>
              <strong>Correction:</strong> Request correction of inaccurate or incomplete
              information
            </ListItem>
            <ListItem>
              <strong>Deletion:</strong> Request deletion of your account and associated personal
              data
            </ListItem>
            <ListItem>
              <strong>Portability:</strong> Request your data in a portable format
            </ListItem>
            <ListItem>
              <strong>Objection:</strong> Object to certain processing of your data
            </ListItem>
          </List>
          <Paragraph>
            To exercise these rights, contact me at{" "}
            <TextLink href="mailto:support@nev.so">support@nev.so</TextLink>. I will respond within
            30 days.
          </Paragraph>
        </Section>

        <Section index={6}>
          <SectionTitle>7. Cookies and Tracking</SectionTitle>
          <Paragraph>
            I use essential cookies required for authentication and site functionality:
          </Paragraph>
          <List>
            <ListItem>
              <strong>Session cookies:</strong> Managed by Clerk for authentication
            </ListItem>
            <ListItem>
              <strong>Preference cookies:</strong> To remember your theme and settings
            </ListItem>
          </List>
          <Paragraph>
            I do not use advertising cookies or sell your data to third parties. Vercel Analytics
            collects anonymous, aggregated data that does not personally identify you.
          </Paragraph>
        </Section>

        <Section index={7}>
          <SectionTitle>8. Data Security</SectionTitle>
          <Paragraph>
            I implement reasonable security measures to protect your personal information,
            including:
          </Paragraph>
          <List>
            <ListItem>HTTPS encryption for all data in transit</ListItem>
            <ListItem>Secure authentication via Clerk</ListItem>
            <ListItem>Access controls for administrative functions</ListItem>
            <ListItem>Regular security updates and monitoring</ListItem>
          </List>
          <Paragraph>
            However, no method of transmission over the internet is 100% secure. I cannot guarantee
            absolute security.
          </Paragraph>
        </Section>

        <Section index={8}>
          <SectionTitle>9. Children&apos;s Privacy</SectionTitle>
          <Paragraph>
            This website and the Nevulounge are not intended for users under 16 years of age. I do
            not knowingly collect personal information from children under 16. If you believe a
            child under 16 has provided me with personal information, please contact me at{" "}
            <TextLink href="mailto:support@nev.so">support@nev.so</TextLink> so I can delete such
            information.
          </Paragraph>
        </Section>

        <Section index={9}>
          <SectionTitle>10. International Data Transfers</SectionTitle>
          <Paragraph>
            Your data may be processed in countries outside Australia where our service providers
            operate (including the United States). These providers are contractually obligated to
            protect your data in accordance with applicable laws.
          </Paragraph>
        </Section>

        <Section index={10}>
          <SectionTitle>11. Changes to This Policy</SectionTitle>
          <Paragraph>
            I may update this Privacy Policy from time to time. Significant changes will be
            communicated via the website or email notification. Your continued use of the services
            after changes constitutes acceptance of the updated policy.
          </Paragraph>
        </Section>

        <Section index={11}>
          <SectionTitle>12. Contact</SectionTitle>
          <Paragraph>
            If you have questions about this Privacy Policy or wish to exercise your privacy rights,
            contact me at:
          </Paragraph>
          <ContactInfo>
            <Paragraph>
              <strong>Email:</strong>{" "}
              <TextLink href="mailto:support@nev.so">support@nev.so</TextLink>
            </Paragraph>
            <Paragraph>
              <strong>Location:</strong> Melbourne, Victoria, Australia
            </Paragraph>
          </ContactInfo>
        </Section>
      </Container>

      <PageFooter />

      <Head key="privacy">
        <title>Privacy | Nevulo</title>
        <meta
          name="description"
          content="Privacy Policy for nev.so and Nevulounge. Learn how we collect, use, and protect your personal information."
        />
        <meta property="og:title" content="Privacy | Nevulo" />
        <meta
          property="og:description"
          content="Privacy Policy for nev.so and Nevulounge. Learn how we collect, use, and protect your personal information."
        />
        <meta property="og:url" content="https://nev.so/privacy" />
        <meta property="og:site_name" content="Nevulo" />
        <meta
          property="og:image"
          content="https://nev.so/api/og?title=Privacy%20Policy&subtitle=How%20we%20handle%20your%20data"
        />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Privacy | Nevulo" />
        <meta name="twitter:description" content="Privacy Policy for nev.so and Nevulounge." />
        <meta
          name="twitter:image"
          content="https://nev.so/api/og?title=Privacy%20Policy&subtitle=How%20we%20handle%20your%20data"
        />
      </Head>
    </TopNavView>
  );
}

/**
 * True while the page entrance plays (spec §5.4). A section that reveals by
 * then was on screen at load, so it waits its turn behind the PageHeader.
 */
function useEntering(): boolean {
  const [entering, setEntering] = useState(true);
  useEffect(() => {
    const timer = window.setTimeout(() => setEntering(false), FIRST_BLOCK_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, []);
  return entering;
}

/**
 * A legal section: its blocks reveal one after another as it scrolls in. The
 * first follows "Last updated" on mount; later sections already on screen at
 * load queue behind it in page order, and the rest play as they scroll in.
 */
function Section({ children, index }: { children: ReactNode; index: number }) {
  const entering = useEntering();
  const first = index === 0;
  const steps = Math.min(1 + index * SECTION_STEPS, STAGGER.maxSteps);
  return (
    <SectionGroup
      forwardedAs="section"
      size="sm"
      blur={false}
      immediate={first}
      baseDelay={first || entering ? FIRST_BLOCK_DELAY_MS + steps * STAGGER.block : 0}
    >
      {children}
    </SectionGroup>
  );
}

/* Legal prose (spec §10.2): Figtree 17px in a 64ch measure, on the page column */
const Container = styled.main`
  width: min(100% - 2 * var(--gutter), var(--col-wide));
  margin: 0 auto;
  /* the page footer brings its own gap */
  font-family: var(--font-sans);
  font-size: 17px;
  color: var(--ink-muted);

  & > * {
    max-width: 64ch;
  }
`;

const LastUpdated = styled.p`
  margin: 0 0 40px;
  font-size: 13.5px;
  font-weight: 500;
  letter-spacing: 0.005em;
  line-height: 1.45;
  color: var(--ink-faint);
`;

const SectionGroup = styled(FadeUpGroup)`
  margin-bottom: clamp(40px, 5vw, 56px);
`;

/* the H3 recipe (spec §3.3) on a semantic h2 */
const SectionTitle = styled.h2`
  margin: 0 0 16px;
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

const SubSection = styled.div`
  margin-bottom: 1.5em;
`;

const SubTitle = styled.h3`
  margin: 0 0 0.5em;
  font-size: 1em;
  font-weight: 600;
  letter-spacing: -0.003em;
  line-height: 1.4;
  color: var(--ink);
`;

const Paragraph = styled.p`
  margin: 0 0 1em;
  font-size: 1em;
  letter-spacing: -0.003em;
  line-height: 1.65;
  color: var(--ink-muted);

  strong {
    font-weight: 600;
    color: var(--ink);
  }
`;

const List = styled.ul`
  margin: 0 0 1em;
  padding-left: 1.25em;
  /* preflight strips list markers; legal lists keep their rose bullets */
  list-style: disc outside;

  li::marker {
    color: var(--rose-fill);
  }
`;

const ListItem = styled.li`
  margin-bottom: 0.5em;
  padding-left: 0.25em;
  font-size: 1em;
  letter-spacing: -0.003em;
  line-height: 1.65;
  color: var(--ink-muted);

  strong {
    font-weight: 600;
    color: var(--ink);
  }
`;

/* hairlines replace boxes */
const ContactInfo = styled.div`
  margin-top: 1em;
  padding-left: 20px;
  border-left: 1px solid var(--hairline-strong);

  p {
    margin-bottom: 0.4em;

    &:last-child {
      margin-bottom: 0;
    }
  }
`;
