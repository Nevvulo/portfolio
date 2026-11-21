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

export default function Terms() {
  useVeil({ intensity: 0.4, dimTo: 1, motion: "still", warm: 0, heroBoost: false });

  return (
    <TopNavView>
      <SimpleNavbar title="Terms of Service" />

      <Container>
        <FadeUp size="sm" immediate delay={FIRST_BLOCK_DELAY_MS}>
          <LastUpdated>Last updated: December 2024</LastUpdated>
        </FadeUp>

        <Section index={0}>
          <SectionTitle>1. Acceptance of Terms</SectionTitle>
          <Paragraph>
            By accessing or using nev.so and its associated services, including the Nevulounge
            community platform (collectively, the &quot;Services&quot;), you agree to be bound by
            these Terms of Service (&quot;Terms&quot;). If you do not agree to these Terms, you must
            not use the Services.
          </Paragraph>
          <Paragraph>
            These Services are operated by Blake (&quot;Nevulo&quot;, &quot;I&quot;, &quot;me&quot;,
            or &quot;my&quot;), an individual based in Melbourne, Victoria, Australia.
          </Paragraph>
        </Section>

        <Section index={1}>
          <SectionTitle>2. Eligibility</SectionTitle>
          <Paragraph>
            You must be at least <strong>16 years of age</strong> to use these Services. By using
            the Services, you represent and warrant that you meet this age requirement.
          </Paragraph>
          <Paragraph>
            If you are using the Services on behalf of an organisation, you represent that you have
            the authority to bind that organisation to these Terms.
          </Paragraph>
        </Section>

        <Section index={2}>
          <SectionTitle>3. Account Registration</SectionTitle>
          <Paragraph>
            To access certain features, you must create an account. When registering, you agree to:
          </Paragraph>
          <List>
            <ListItem>Provide accurate and complete information</ListItem>
            <ListItem>Maintain the security of your account credentials</ListItem>
            <ListItem>Promptly update any changes to your information</ListItem>
            <ListItem>Accept responsibility for all activities under your account</ListItem>
            <ListItem>Maintain only one account per person</ListItem>
          </List>
          <Paragraph>
            I reserve the right to suspend or terminate accounts that violate these Terms or are
            used for fraudulent purposes.
          </Paragraph>
        </Section>

        <Section index={3}>
          <SectionTitle>4. Nevulounge Community</SectionTitle>
          <Paragraph>
            The Nevulounge is an exclusive community platform for supporters. By participating, you
            agree to:
          </Paragraph>
          <SubSection>
            <SubTitle>Community Guidelines</SubTitle>
            <List>
              <ListItem>
                Treat all members with respect; no harassment, hate speech, or discrimination
              </ListItem>
              <ListItem>
                Refrain from spam, excessive self-promotion, or disruptive behaviour
              </ListItem>
              <ListItem>
                Keep all content safe for work; no NSFW, gore, or disturbing material
              </ListItem>
              <ListItem>Not engage in or promote illegal activities</ListItem>
              <ListItem>
                Not share others&apos; personal information without consent (doxxing)
              </ListItem>
              <ListItem>Follow channel-specific rules and intended purposes</ListItem>
            </List>
          </SubSection>
          <SubSection>
            <SubTitle>Enforcement</SubTitle>
            <Paragraph>
              Violations may result in warnings, temporary mutes, or permanent bans at my sole
              discretion. Moderator decisions are final. Severe violations (harassment, illegal
              content, threats) may result in immediate permanent removal without warning.
            </Paragraph>
          </SubSection>
        </Section>

        <Section index={4}>
          <SectionTitle>5. User Content</SectionTitle>
          <Paragraph>
            You retain ownership of content you submit (&quot;User Content&quot;), including
            messages, profile information, and uploaded media. By submitting User Content, you grant
            me a non-exclusive, worldwide, royalty-free licence to:
          </Paragraph>
          <List>
            <ListItem>Display, distribute, and store your content as part of the Services</ListItem>
            <ListItem>Create backups and archives for operational purposes</ListItem>
            <ListItem>Modify formatting for display across different devices</ListItem>
          </List>
          <Paragraph>
            You represent that you have all necessary rights to submit User Content and that it does
            not infringe any third-party rights. I may remove User Content that violates these Terms
            without notice.
          </Paragraph>
        </Section>

        <Section index={5}>
          <SectionTitle>6. Supporter Subscriptions</SectionTitle>
          <Paragraph>
            The Services offer paid supporter tiers (&quot;Super Legend&quot; and &quot;Super Legend
            II&quot;) that provide additional features and access.
          </Paragraph>
          <SubSection>
            <SubTitle>Payment and Billing</SubTitle>
            <List>
              <ListItem>
                Subscriptions are processed through Clerk Billing (powered by Stripe)
              </ListItem>
              <ListItem>
                Supporter status may also be granted through Twitch subscriptions or Discord server
                boosts
              </ListItem>
              <ListItem>Prices are displayed in your local currency where supported</ListItem>
              <ListItem>Subscriptions automatically renew unless cancelled</ListItem>
            </List>
          </SubSection>
          <SubSection>
            <SubTitle>Refunds</SubTitle>
            <Paragraph>
              Supporter subscriptions are generally non-refundable. However, this does not affect
              your rights under the Australian Consumer Law. If you believe you are entitled to a
              refund under consumer protection laws, please contact{" "}
              <TextLink href="mailto:support@nev.so">support@nev.so</TextLink>.
            </Paragraph>
          </SubSection>
          <SubSection>
            <SubTitle>Cancellation</SubTitle>
            <Paragraph>
              You may cancel your subscription at any time through your account settings. You will
              retain access to supporter features until the end of your current billing period.
            </Paragraph>
          </SubSection>
        </Section>

        <Section index={6}>
          <SectionTitle>7. Blog and Educational Content</SectionTitle>
          <Paragraph>
            The blog and educational content on this website are provided for informational purposes
            only. While I strive for accuracy:
          </Paragraph>
          <List>
            <ListItem>Content represents my personal views and experiences</ListItem>
            <ListItem>Technical information may become outdated</ListItem>
            <ListItem>
              Nothing constitutes professional, legal, financial, or medical advice
            </ListItem>
            <ListItem>You should independently verify information before relying on it</ListItem>
            <ListItem>I am not liable for any decisions made based on this content</ListItem>
          </List>
          <Paragraph>
            If you find errors or outdated information, please let me know at{" "}
            <TextLink href="mailto:support@nev.so">support@nev.so</TextLink> so I can correct it.
          </Paragraph>
        </Section>

        <Section index={7}>
          <SectionTitle>8. Projects and Third-Party Software</SectionTitle>
          <Paragraph>
            This website showcases various personal and professional projects. Please note:
          </Paragraph>
          <List>
            <ListItem>Each project may have its own terms, licences, and privacy policies</ListItem>
            <ListItem>
              Projects for employers or clients are subject to their respective terms
            </ListItem>
            <ListItem>
              Open-source projects are governed by their specific licences (e.g., MIT, GPL)
            </ListItem>
            <ListItem>
              Links to external projects or services are provided for convenience; I am not
              responsible for their content or practices
            </ListItem>
          </List>
        </Section>

        <Section index={8}>
          <SectionTitle>9. Intellectual Property</SectionTitle>
          <Paragraph>
            Unless otherwise stated, I own or licence all intellectual property rights in the
            Services, including:
          </Paragraph>
          <List>
            <ListItem>Website design, code, and functionality</ListItem>
            <ListItem>Original written content and blog posts</ListItem>
            <ListItem>Graphics, logos, and branding (Nevulo, Nevulounge)</ListItem>
            <ListItem>Custom features and implementations</ListItem>
          </List>
          <Paragraph>
            You may not reproduce, distribute, or create derivative works without permission, except
            as permitted by fair use or with explicit written consent.
          </Paragraph>
        </Section>

        <Section index={9}>
          <SectionTitle>10. Disclaimer of Warranties</SectionTitle>
          <Paragraph>
            The Services are provided &quot;as is&quot; and &quot;as available&quot; without
            warranties of any kind, either express or implied, including but not limited to:
          </Paragraph>
          <List>
            <ListItem>Warranties of merchantability or fitness for a particular purpose</ListItem>
            <ListItem>
              Warranties that the Services will be uninterrupted, secure, or error-free
            </ListItem>
            <ListItem>Warranties regarding the accuracy or reliability of any content</ListItem>
          </List>
          <Paragraph>
            This is a personal project operated in my spare time. While I strive to maintain quality
            and availability, I cannot guarantee continuous service.
          </Paragraph>
        </Section>

        <Section index={10}>
          <SectionTitle>11. Limitation of Liability</SectionTitle>
          <Paragraph>
            To the maximum extent permitted by law, I shall not be liable for any indirect,
            incidental, special, consequential, or punitive damages arising from:
          </Paragraph>
          <List>
            <ListItem>Your use or inability to use the Services</ListItem>
            <ListItem>Any User Content or conduct of third parties</ListItem>
            <ListItem>Unauthorised access to your data</ListItem>
            <ListItem>Any errors, bugs, or service interruptions</ListItem>
          </List>
          <Paragraph>
            My total liability for any claims shall not exceed the amount you paid (if any) for the
            Services in the 12 months preceding the claim.
          </Paragraph>
        </Section>

        <Section index={11}>
          <SectionTitle>12. Australian Consumer Law</SectionTitle>
          <Highlight>
            <Paragraph>
              Nothing in these Terms excludes, restricts, or modifies any rights you may have under
              the Australian Consumer Law (Schedule 2 of the Competition and Consumer Act 2010) or
              other consumer protection laws that cannot be excluded by agreement.
            </Paragraph>
            <Paragraph>
              If you are an Australian consumer, you are entitled to certain guarantees under the
              Australian Consumer Law, including guarantees that services will be provided with due
              care and skill.
            </Paragraph>
          </Highlight>
        </Section>

        <Section index={12}>
          <SectionTitle>13. Indemnification</SectionTitle>
          <Paragraph>
            You agree to indemnify and hold me harmless from any claims, damages, losses, or
            expenses (including legal fees) arising from:
          </Paragraph>
          <List>
            <ListItem>Your use of the Services</ListItem>
            <ListItem>Your User Content</ListItem>
            <ListItem>Your violation of these Terms</ListItem>
            <ListItem>Your violation of any third-party rights</ListItem>
          </List>
        </Section>

        <Section index={13}>
          <SectionTitle>14. Termination</SectionTitle>
          <Paragraph>
            I may suspend or terminate your access to the Services at any time, with or without
            cause, with or without notice. Reasons for termination may include:
          </Paragraph>
          <List>
            <ListItem>Violation of these Terms or community guidelines</ListItem>
            <ListItem>Fraudulent, abusive, or illegal conduct</ListItem>
            <ListItem>Extended periods of inactivity</ListItem>
            <ListItem>At my discretion for any other reason</ListItem>
          </List>
          <Paragraph>
            Upon termination, your right to use the Services ceases immediately. Sections that
            should survive termination (Limitation of Liability, Indemnification, Governing Law)
            will continue in effect.
          </Paragraph>
        </Section>

        <Section index={14}>
          <SectionTitle>15. Changes to Terms</SectionTitle>
          <Paragraph>
            I may modify these Terms at any time. Material changes will be communicated via the
            website or email. Your continued use of the Services after changes constitutes
            acceptance of the new Terms.
          </Paragraph>
          <Paragraph>I encourage you to review these Terms periodically.</Paragraph>
        </Section>

        <Section index={15}>
          <SectionTitle>16. Governing Law</SectionTitle>
          <Paragraph>
            These Terms are governed by the laws of Victoria, Australia. Any disputes shall be
            resolved in the courts of Victoria, Australia, unless consumer protection laws in your
            jurisdiction provide otherwise.
          </Paragraph>
        </Section>

        <Section index={16}>
          <SectionTitle>17. Severability</SectionTitle>
          <Paragraph>
            If any provision of these Terms is found to be unenforceable, the remaining provisions
            will continue in full force and effect. The unenforceable provision will be modified to
            the minimum extent necessary to make it enforceable.
          </Paragraph>
        </Section>

        <Section index={17}>
          <SectionTitle>18. Entire Agreement</SectionTitle>
          <Paragraph>
            These Terms, together with the Privacy Policy, constitute the entire agreement between
            you and me regarding the Services and supersede any prior agreements.
          </Paragraph>
        </Section>

        <Section index={18}>
          <SectionTitle>19. Contact</SectionTitle>
          <Paragraph>If you have questions about these Terms, please contact me at:</Paragraph>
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

      <Head key="terms">
        <title>Terms | Nevulo</title>
        <meta
          name="description"
          content="Terms of Service for nev.so and Nevulounge. Read our terms governing the use of our services."
        />
        <meta property="og:title" content="Terms | Nevulo" />
        <meta
          property="og:description"
          content="Terms of Service for nev.so and Nevulounge. Read our terms governing the use of our services."
        />
        <meta property="og:url" content="https://nev.so/terms" />
        <meta property="og:site_name" content="Nevulo" />
        <meta
          property="og:image"
          content="https://nev.so/api/og?title=Terms%20of%20Service&subtitle=Rules%20and%20guidelines%20for%20using%20our%20services"
        />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Terms | Nevulo" />
        <meta name="twitter:description" content="Terms of Service for nev.so and Nevulounge." />
        <meta
          name="twitter:image"
          content="https://nev.so/api/og?title=Terms%20of%20Service&subtitle=Rules%20and%20guidelines%20for%20using%20our%20services"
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

const Highlight = styled.div`
  margin: 1em 0;
  padding: 2px 0 2px 20px;
  border-left: 2px solid var(--rose-fill);

  p {
    color: var(--ink);
  }

  p:last-child {
    margin-bottom: 0;
  }
`;
