import { PageFooter } from "@/components/editorial/Colophon";
import { useQuery as useRQ } from "@tanstack/react-query";
import { ArrowRight, Bot, Calendar, Eye, Sparkles } from "lucide-react";
import Head from "next/head";
import Link from "next/link";
import { type ReactNode, useEffect, useState } from "react";
import styled from "styled-components";
import { TopNavView } from "../../components/layout/topnav";
import { SimpleNavbar } from "../../components/navbar/simple";
import { getPreLLMPosts } from "@/src/db/client/queries";
import { PageHeader } from "@/components/editorial/PageHeader";
import { DrawOnLine } from "@/components/motion/DrawOn";
import { FadeUp, FadeUpGroup } from "@/components/motion/FadeUp";
import { TextLink } from "@/components/ui/TextLink";
import { STAGGER } from "@/constants/motion";
import { useVeil } from "@/lib/veil-store";

/** The first content block follows the PageHeader entrance (spec §5.4) */
const FIRST_BLOCK_DELAY_MS = 420;
/** The disclosures section and the status rows queue behind the promise's two blocks */
const DISCLOSURES_DELAY_MS = FIRST_BLOCK_DELAY_MS + 2 * STAGGER.block;
const STATUSES_DELAY_MS = DISCLOSURES_DELAY_MS + 2 * STAGGER.block;

/**
 * True while the page entrance plays (spec §5.4). A block that reveals by then
 * was on screen at load, so it waits its turn behind the PageHeader.
 */
function useEntering(): boolean {
  const [entering, setEntering] = useState(true);
  useEffect(() => {
    const timer = window.setTimeout(() => setEntering(false), FIRST_BLOCK_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, []);
  return entering;
}

export default function AIDisclosure() {
  useVeil({ intensity: 0.4, dimTo: 1, motion: "still", warm: 0, heroBoost: false });
  const entering = useEntering();

  const { data: preLLMPosts } = useRQ({
    queryKey: ["preLLMPosts"],
    queryFn: () => getPreLLMPosts(6),
    staleTime: 60_000,
  });

  return (
    <TopNavView>
      <SimpleNavbar />
      <PageHeader
        title="AI Disclosure"
        annotation="no clankers here!"
        lede="Transparency about how content is created."
      />

      <Container>
        <InfoBox immediate baseDelay={FIRST_BLOCK_DELAY_MS}>
          <div>
            <InfoRule />
            <InfoBoxTitle>I do not use AI to generate my content.</InfoBoxTitle>
          </div>
          <InfoBoxText>
            Every article, tutorial, opinion piece, etc. on this site is written by me. I'm
            passionate about teaching difficult concepts to real people, and creating content
            which represents my unique (sometimes strange) style.
          </InfoBoxText>
        </InfoBox>

        <Section baseDelay={entering ? DISCLOSURES_DELAY_MS : 0}>
          <SectionHeader>Disclosures on learning content</SectionHeader>
          <Paragraph>
            At the bottom of the credits in articles, you'll see small writing disclosing exactly
            how the content you're reading was produced. Whether AI was or wasn't involved (even in
            a small way), you'll see three distinct disclosures, explained below:
          </Paragraph>
        </Section>

        <BadgeSection forwardedAs="ul" size="sm" baseDelay={entering ? STATUSES_DELAY_MS : 0}>
          <BadgeCard>
            <BadgeHeader>
              <BadgeIconWrapper $variant="none">
                <Bot size={16} />
              </BadgeIconWrapper>
              <BadgeTitle>Written without AI assistance</BadgeTitle>
            </BadgeHeader>
            <BadgeDescription>
              <b>The vast majority of content on this site has no AI involvement whatsoever</b>.
              <br />
              There are plenty of articles available now that were written prior to the rise of
              large language models. I'm proud to continue putting in the same amount of effort and
              remain committed to authentic, human-created content.
              <br />
            </BadgeDescription>
            <BadgeNote>
              When you see this status, you can be confident the content was written, edited, and
              refined entirely by human effort.
            </BadgeNote>
          </BadgeCard>

          <BadgeCard>
            <BadgeHeader>
              <BadgeIconWrapper $variant="reviewed">
                <Eye size={16} />
              </BadgeIconWrapper>
              <BadgeTitle>AI-reviewed for clarity</BadgeTitle>
            </BadgeHeader>
            <BadgeDescription>
              In rare cases, I may use AI tools to review my writing for grammar, spelling
              corrections, clarity improvements in technical explanations, and formatting
              consistency.
              <br />
              <br />
              After completing a draft, I'll use one of the latest AI models (ie. Opus 4.5) to act
              as a proofreader & flow checker.
              <br />
              <br />
              My main workflow involves writing the entire content myself, and using an AI model for
              a few minutes for discoverability on improvements.
              <br />
            </BadgeDescription>
            <BadgeNote>
              <strong>This is fundamentally different from AI-generated content.</strong> Think of
              it like using a spell-checker or asking a colleague to proofread. The AI does not
              contribute ideas, opinions, or original content. The substance, voice, and perspective
              remain entirely mine.
            </BadgeNote>
          </BadgeCard>

          <BadgeCard>
            <BadgeHeader>
              <BadgeIconWrapper $variant="assisted">
                <Sparkles size={16} />
              </BadgeIconWrapper>
              <BadgeTitle>AI-assisted (&lt;10% content)</BadgeTitle>
            </BadgeHeader>
            <BadgeDescription>
              For the sake of authenticity and value, I avoid AI involvement in writing.
              <br />
              <br />
              On very rare occasions, AI tools may have influenced a small portion (less than 10%)
              of the content. This might include helping phrase a particularly tricky technical
              explanation, suggesting alternative ways to structure a complex paragraph, or
              assisting with boilerplate code examples.
            </BadgeDescription>
            <BadgeNote>
              I do not use the final result from any LLM directly. I carefully consider suggestions,
              consult other sources, ensuring what comes out is what I wanted to convey.
            </BadgeNote>
          </BadgeCard>
        </BadgeSection>

        <Section>
          <SectionHeader>Why does this matter in the first place?</SectionHeader>
          <Paragraph>
            As AI becomes more prevalent, and the curiosity goes up around what is genuinely
            authentic, I want to provide the highest amount of transparency I can to readers to
            maintain trust.
            <br />
            <br />
            Trust is one thing (you can choose whether you want to trust or not!), but your
            experience also matters to me. I want everybody (human or bot, I guess), to have an
            exceptional experience, and I work really hard to make sure that happens.
          </Paragraph>
        </Section>

        <Section>
          <SectionHeader>What are my general thoughts on AI?</SectionHeader>
          <Paragraph>
            In the rough landscape we're in now, with autocomplete at every corner, and AI shoved
            down our throats, it's time for something different.
            <br />
            <br />
            Authenticity doesn't just <i>matter</i>, it's all we've got, what with "dead internet
            theory", and a storm of "AI slop".
          </Paragraph>
          <Paragraph>
            <i>Life</i> is special. Provided you're not a bot reading this, we shouldn't forget what
            made the Internet so great in the first place; the ability to connect, share knowledge,
            explore.
          </Paragraph>
          <Paragraph>
            That's why I'm committed to continue creating content that actively fights against
            delegating to AI.
            <br />
            I'm worried about a world of "abundance", where any possible data format can be
            generated in any possible permutation with enough effort. More than anything, I just
            want to continue providing and growing the content that readers know, and may prefer.
            <br />
            <br />
            I've spent years, nearly a decade building up my software engineering knowledge, working
            at various companies, building hundreds of tools in that time. It has been hard as hell.
            <br />
            <br />
            But, in a new world with AI, there's just a lot of confusion. Can I use AI to help me in
            my workflow? Should I? Defining and learning what is acceptable, and what isn't. Perhaps
            there's <i>no</i> use case for LLMs and this is a bigger problem than it seems.
            <br />
            <br />
            Though it's easy to generate whatever result you need, I'm hedging my bets on the idea
            that quality, <i>care</i>, and love, will prevail.
          </Paragraph>
        </Section>

        {preLLMPosts && preLLMPosts.length > 0 && (
          <PreLLMSection forwardedAs="section">
            <PreLLMHeader>
              <Calendar size={20} aria-hidden="true" />
              <span>Need 100% guarantee? Content released before 2023</span>
            </PreLLMHeader>
            <PreLLMDescription>
              ChatGPT was launched on November 30th, 2022. <br />
              These articles were published before that time, when large language models weren't
              widely available or sophisticated.
            </PreLLMDescription>
            <PreLLMGrid>
              {preLLMPosts.map((post) => (
                <PreLLMCard key={post.id} href={`/learn/${post.slug}`}>
                  <PreLLMCardTitle>{post.title}</PreLLMCardTitle>
                  <PreLLMCardDate>
                    {new Date(post.publishedAt).toLocaleDateString("en-US", {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                    })}
                  </PreLLMCardDate>
                  <PreLLMCardArrow>
                    <ArrowRight size={14} />
                  </PreLLMCardArrow>
                </PreLLMCard>
              ))}
            </PreLLMGrid>
          </PreLLMSection>
        )}

        <Section>
          <SectionHeader>Questions?</SectionHeader>
          <Paragraph>
            If you have questions about any specific article or my content creation process, feel
            free to reach out at <TextLink href="mailto:support@nev.so">support@nev.so</TextLink>.
          </Paragraph>
        </Section>

        <FadeUp size="sm">
          <LastUpdated>Last updated: January 2026</LastUpdated>
        </FadeUp>
      </Container>

      <PageFooter />

      <Head key="ai-disclosure">
        <title>AI Disclosure | Nevulo</title>
        <meta
          name="description"
          content="Learn about how AI tools are (and aren't) used in creating content on nev.so. Committed to authentic, human-written content."
        />
        <meta property="og:title" content="AI Disclosure | Nevulo" />
        <meta
          property="og:description"
          content="Learn about how AI tools are (and aren't) used in creating content on nev.so. Committed to authentic, human-written content."
        />
        <meta property="og:url" content="https://nev.so/ai-disclosure" />
        <meta property="og:site_name" content="Nevulo" />
        <meta
          property="og:image"
          content="https://nev.so/api/og?title=AI%20Disclosure&subtitle=Commitment%20to%20authentic%20content"
        />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="AI Disclosure | Nevulo" />
        <meta
          name="twitter:description"
          content="Learn about how AI tools are (and aren't) used in creating content on nev.so."
        />
        <meta
          name="twitter:image"
          content="https://nev.so/api/og?title=AI%20Disclosure&subtitle=Commitment%20to%20authentic%20content"
        />
      </Head>
    </TopNavView>
  );
}

/* Prose (spec §10.2): Figtree 17px in a 64ch measure, on the page column */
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

/* the headline promise, set as a pull-quote under a rose rule */
const InfoBox = styled(FadeUpGroup)`
  margin-bottom: clamp(48px, 6vw, 72px);
`;

/* draws in with the title, so nothing paints ahead of the entrance */
const InfoRule = styled(DrawOnLine)`
  margin-bottom: 20px;
  color: var(--rose);
`;

const InfoBoxTitle = styled.p`
  margin: 0 0 14px;
  font-family: var(--font-serif-display);
  font-style: italic;
  font-variation-settings: var(--fr-text);
  font-size: clamp(24px, 1vw + 18px, 30px);
  font-weight: 380;
  letter-spacing: -0.005em;
  line-height: 1.3;
  color: var(--ink);
`;

const InfoBoxText = styled.p`
  margin: 0;
  font-size: 1em;
  letter-spacing: -0.003em;
  line-height: 1.65;
  color: var(--ink-muted);
`;

/** A prose section: its blocks reveal one after another as it scrolls in */
function Section({ children, baseDelay = 0 }: { children: ReactNode; baseDelay?: number }) {
  return (
    <SectionGroup forwardedAs="section" size="sm" blur={false} baseDelay={baseDelay}>
      {children}
    </SectionGroup>
  );
}

const SectionGroup = styled(FadeUpGroup)`
  margin-bottom: clamp(40px, 5vw, 56px);
`;

/* the H3 recipe (spec §3.3) on a semantic h2 */
const sectionTitle = `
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

const SectionHeader = styled.h2`
  ${sectionTitle}
`;

const Paragraph = styled.p`
  margin: 0 0 1em;
  font-size: 1em;
  letter-spacing: -0.003em;
  line-height: 1.65;
  color: var(--ink-muted);

  i {
    color: var(--ink);
  }
`;

// Disclosure statuses: typographic rows between hairlines, no boxes

const BadgeSection = styled(FadeUpGroup)`
  margin: 0 0 clamp(48px, 6vw, 72px);
  padding: 0;
  list-style: none;
  border-bottom: 1px solid var(--hairline);
`;

const BadgeCard = styled.li`
  padding: 28px 0;
  border-top: 1px solid var(--hairline);
`;

const BadgeHeader = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
`;

const BadgeIconWrapper = styled.div<{ $variant: "none" | "reviewed" | "assisted" }>`
  display: inline-flex;
  flex-shrink: 0;
  color: ${(p) =>
    p.$variant === "reviewed"
      ? "var(--lilac)"
      : p.$variant === "assisted"
        ? "var(--honey)"
        : "var(--ink-faint)"};

  svg {
    width: 18px;
    height: 18px;
  }
`;

const BadgeTitle = styled.h3`
  margin: 0;
  font-family: var(--font-serif-display);
  font-variation-settings: "SOFT" 50;
  font-size: 22px;
  font-weight: 540;
  letter-spacing: -0.01em;
  line-height: 1.2;
  color: var(--ink);
`;

const BadgeDescription = styled.p`
  margin: 0 0 16px;
  font-size: 1em;
  letter-spacing: -0.003em;
  line-height: 1.65;
  color: var(--ink-muted);

  b {
    font-weight: 600;
    color: var(--ink);
  }
`;

const BadgeNote = styled.p`
  margin: 0;
  padding-left: 16px;
  border-left: 1px solid var(--hairline-strong);
  font-size: 15px;
  line-height: 1.6;
  color: var(--ink-faint);

  strong {
    font-weight: 600;
    color: var(--ink-muted);
  }
`;

// Pre-LLM articles: a two-column list of rows

const PreLLMSection = styled(FadeUpGroup)`
  && {
    max-width: none;
  }

  margin-bottom: clamp(48px, 6vw, 72px);
`;

const PreLLMHeader = styled.h2`
  ${sectionTitle}
  display: flex;
  align-items: center;
  gap: 12px;

  svg {
    flex: none;
    width: 20px;
    height: 20px;
    color: var(--rose-fill);
  }
`;

const PreLLMDescription = styled.p`
  max-width: 64ch;
  margin: 0 0 24px;
  font-size: 15px;
  line-height: 1.6;
  color: var(--ink-faint);
`;

const PreLLMGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  column-gap: 40px;
`;

const PreLLMCardTitle = styled.h3`
  margin: 0 0 4px;
  font-family: var(--font-sans);
  font-size: 16px;
  font-weight: 500;
  line-height: 1.4;
  color: var(--ink);
  transition: color var(--dur-micro) var(--ease-silk);
`;

const PreLLMCardDate = styled.span`
  font-size: 13.5px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  color: var(--ink-faint);
`;

const PreLLMCardArrow = styled.span`
  position: absolute;
  top: 16px;
  right: 0;
  display: inline-flex;
  color: var(--ink-faint);
  transition:
    color var(--dur-micro) var(--ease-silk),
    transform var(--dur-hover) var(--ease-silk);
`;

const PreLLMCard = styled(Link)`
  position: relative;
  display: block;
  padding: 14px 28px 14px 0;
  border-top: 1px solid var(--hairline);
  text-decoration: none;

  @media (hover: hover) {
    &:hover ${PreLLMCardTitle} {
      color: var(--rose);
    }

    &:hover ${PreLLMCardArrow} {
      color: var(--rose);
      transform: translateX(4px);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    &:hover ${PreLLMCardArrow} {
      transform: none;
    }
  }
`;

const LastUpdated = styled.p`
  margin: 0;
  font-size: 13.5px;
  font-weight: 500;
  letter-spacing: 0.005em;
  line-height: 1.45;
  color: var(--ink-faint);
`;
