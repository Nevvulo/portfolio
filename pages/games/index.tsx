import { PageFooter } from "@/components/editorial/Colophon";
import Head from "next/head";
import Image from "next/image";
import styled, { css } from "styled-components";
import GolfquestBanner from "../../assets/img/games/golfquest.png";
import { StrippedLink } from "../../components/generics";
import { SimpleNavbar } from "../../components/navbar/simple";
import { PageHeader } from "@/components/editorial/PageHeader";
import { FadeUpGroup } from "@/components/motion/FadeUp";
import { useVeil } from "@/lib/veil-store";

export default function GamesPage() {
  useVeil({ intensity: 0.85, dimTo: 0.72, motion: "live", warm: 0.2, heroBoost: false });

  return (
    <PageWrapper>
      <SimpleNavbar />
      <PageHeader
        title="games"
        lede="Golf on Roblox, plus one more that's still under wraps."
      />

      <MainContent>
        <GamesGrid immediate baseDelay={420} variant="lift">
          {/* Golfquest Card */}
          <GameCard href="/games/golfquest">
            <GameMedia>
              <Image
                src={GolfquestBanner}
                alt="Golfquest"
                fill
                sizes="(max-width: 860px) 100vw, 640px"
                style={{ objectFit: "cover" }}
                priority
              />
            </GameMedia>
            <GameContent>
              <HandTagRow>
                <HandTag>Pre-release · play now</HandTag>
                <HandTag>Roblox</HandTag>
              </HandTagRow>
              <GameTitle>
                Golfquest
                <TitleArrow aria-hidden="true">→</TitleArrow>
              </GameTitle>
              <GameDescription>
                A golf adventure game combining precision mechanics with exploration through
                beautifully crafted courses. Out now in pre-release on Roblox.
              </GameDescription>
              <GameTags>
                <GameTag $tone="mint">Golf</GameTag>
                <GameTag $tone="rose">Adventure</GameTag>
                <GameTag $tone="lilac">Multiplayer</GameTag>
              </GameTags>
            </GameContent>
          </GameCard>

          {/* Secret Project slot */}
          <SecretGameCard>
            <SecretIcon aria-hidden="true">?</SecretIcon>
            <HandTagRow $center>
              <HandTag>Coming 2027</HandTag>
            </HandTagRow>
            <SecretTitle>Secret Project</SecretTitle>
            <SecretDescription>
              Something new is in the works. Reveal coming in a few weeks.
            </SecretDescription>
            <SecretHint>Stay tuned...</SecretHint>
          </SecretGameCard>
        </GamesGrid>
      </MainContent>

      <PageFooter />

      <Head key="games">
        <title>Games | Nevulo</title>
        <meta
          name="description"
          content="Explore games I'm developing, including Roblox experiences and other game projects."
        />
        <meta property="og:title" content="Games | Nevulo" />
        <meta
          property="og:description"
          content="Explore games I'm developing, including Roblox experiences and other game projects."
        />
        <meta property="og:url" content="https://nev.so/games" />
        <meta property="og:site_name" content="Nevulo" />
        <meta
          property="og:image"
          content="https://nev.so/api/og?title=Games&subtitle=Roblox%20%26%20Game%20Development"
        />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Games | Nevulo" />
        <meta name="twitter:description" content="Explore games I'm developing." />
        <meta
          name="twitter:image"
          content="https://nev.so/api/og?title=Games&subtitle=Roblox%20%26%20Game%20Development"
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
`;

const MainContent = styled.main`
  flex: 1;
  width: min(100% - 2 * var(--gutter), var(--col-wide));
  margin: 0 auto;
  /* the page footer brings its own gap */
`;

const GamesGrid = styled(FadeUpGroup)`
  display: grid;
  grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr);
  gap: 24px;
  align-items: stretch;

  @media (max-width: 860px) {
    grid-template-columns: minmax(0, 1fr);
  }
`;

// ---------------------------------------------------------------------------
// Golfquest: the image-card recipe (spec §7.5)
// ---------------------------------------------------------------------------

const GameMedia = styled.div`
  position: relative;
  height: clamp(200px, 22vw, 300px);
  border-radius: var(--r-md);
  overflow: hidden;
  isolation: isolate;
  background: var(--bg-deep);

  img {
    transition: transform 600ms var(--ease-silk);
  }
`;

const TitleArrow = styled.span`
  display: inline-block;
  margin-left: 0.35em;
  font-family: var(--font-sans);
  font-size: 0.75em;
  font-weight: 500;
  color: var(--ink-faint);
  transition:
    transform var(--dur-hover) var(--ease-silk),
    color var(--dur-micro) var(--ease-silk);
`;

const GameCard = styled(StrippedLink)`
  position: relative;
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: 10px;
  border-radius: var(--r-lg);
  background: var(--surface);
  border: 1px solid var(--surface-border);
  box-shadow: var(--surface-shadow);
  color: var(--ink);
  transition: transform 420ms var(--ease-silk);

  /* highlight border, pre-painted; only its opacity animates */
  &::after {
    content: "";
    position: absolute;
    inset: -1px;
    border-radius: inherit;
    border: 1px solid color-mix(in srgb, var(--rose) 45%, transparent);
    box-shadow: 0 22px 44px -26px var(--glow-rose);
    opacity: 0;
    transition: opacity var(--dur-hover) var(--ease-silk);
    pointer-events: none;
  }

  &:focus-visible::after {
    opacity: 1;
  }

  @media (hover: hover) {
    &:hover {
      transform: translateY(-4px);
    }

    &:hover::after {
      opacity: 1;
    }

    &:hover ${GameMedia} img {
      transform: scale(1.03);
    }

    &:hover ${TitleArrow} {
      transform: translateX(4px);
      color: var(--rose);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    &,
    &:hover,
    &:hover ${GameMedia} img,
    &:hover ${TitleArrow} {
      transform: none;
    }
  }
`;

const GameContent = styled.div`
  display: flex;
  flex-direction: column;
  flex: 1;
  padding: 18px 12px 10px;
`;

/** Platform and release notes, handwritten (Shantell, --honey) */
const HandTagRow = styled.div<{ $center?: boolean }>`
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 6px 16px;
  margin-bottom: 10px;

  ${(p) =>
    p.$center &&
    css`
      justify-content: center;
    `}
`;

const HandTag = styled.span`
  display: inline-block;
  font-family: var(--font-hand);
  font-variation-settings: var(--hand-axes);
  font-size: 15px;
  font-weight: 450;
  line-height: 1.2;
  text-transform: lowercase;
  color: var(--honey);
  rotate: -2deg;

  &:nth-child(even) {
    rotate: 2deg;
  }
`;

const cardTitle = css`
  margin: 0;
  font-family: var(--font-serif-display);
  font-variation-settings: "SOFT" 50;
  font-weight: 560;
  font-size: clamp(22px, 1vw + 16px, 28px);
  letter-spacing: -0.01em;
  line-height: 1.15;
  color: var(--ink);
`;

const GameTitle = styled.h2`
  ${cardTitle}
  margin-bottom: 8px;
`;

const GameDescription = styled.p`
  max-width: 52ch;
  margin: 0 0 20px;
  font-family: var(--font-sans);
  font-size: 16px;
  line-height: 1.6;
  color: var(--ink-muted);
`;

const GameTags = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: auto;
`;

type PillTone = "mint" | "rose" | "lilac";

/* §7.5 pastel pills; mint has no token, so its two spec values live here */
const PILL_TONES: Record<PillTone, ReturnType<typeof css>> = {
  mint: css`
    color: var(--mint);
    background: rgba(159, 227, 199, 0.14);

    [data-theme="light"] & {
      color: var(--mint);
      background: rgba(30, 107, 82, 0.1);
    }
  `,
  rose: css`
    color: var(--rose);
    background: color-mix(in srgb, var(--rose-fill) 14%, transparent);
  `,
  lilac: css`
    color: var(--lilac);
    background: color-mix(in srgb, var(--lilac) 14%, transparent);
  `,
};

const GameTag = styled.span<{ $tone: PillTone }>`
  display: inline-flex;
  align-items: center;
  height: 24px;
  padding: 0 10px;
  border-radius: var(--r-pill);
  font-family: var(--font-sans);
  font-size: 11px;
  font-weight: 600;
  line-height: 1;
  text-transform: lowercase;
  ${(p) => PILL_TONES[p.$tone]}
`;

// ---------------------------------------------------------------------------
// Secret project: an empty, dashed slot rather than a card
// ---------------------------------------------------------------------------

const SecretGameCard = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 280px;
  padding: 40px 28px;
  border-radius: var(--r-lg);
  border: 1px dashed var(--hairline-strong);
  text-align: center;
`;

const SecretIcon = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 64px;
  height: 64px;
  margin-bottom: 18px;
  border-radius: var(--r-md);
  border: 1.5px dashed color-mix(in srgb, var(--lilac) 50%, transparent);
  font-family: var(--font-serif-display);
  font-style: italic;
  font-variation-settings: var(--fr-title);
  font-size: 38px;
  font-weight: 360;
  line-height: 1;
  color: var(--lilac);
  rotate: -4deg;
`;

const SecretTitle = styled.h2`
  ${cardTitle}
  margin-bottom: 8px;
`;

const SecretDescription = styled.p`
  max-width: 32ch;
  margin: 0;
  font-family: var(--font-sans);
  font-size: 15px;
  line-height: 1.6;
  color: var(--ink-muted);
`;

const SecretHint = styled.p`
  margin: 18px 0 0;
  font-family: var(--font-hand);
  font-variation-settings: var(--hand-axes);
  font-size: 17px;
  font-weight: 450;
  line-height: 1.2;
  text-transform: lowercase;
  color: var(--rose);
  rotate: -3deg;
`;
