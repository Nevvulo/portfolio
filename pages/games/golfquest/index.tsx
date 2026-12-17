import Head from "next/head";
import Image from "next/image";
import { useEffect, useState } from "react";
import styled from "styled-components";
import { PageFooter } from "@/components/editorial/Colophon";
import { PageHeader } from "@/components/editorial/PageHeader";
import { FadeUp, FadeUpGroup } from "@/components/motion/FadeUp";
import { Button } from "@/components/ui/Button";
import { GOLFQUEST } from "@/constants/golfquest";
import { STAGGER } from "@/constants/motion";
import { useVeil } from "@/lib/veil-store";
import GolfquestBanner from "../../../assets/img/games/golfquest.png";
import RobloxLogo from "../../../assets/svg/roblox.svg";
import { AnimatedContainer } from "../../../components/container";
import { SimpleNavbar } from "../../../components/navbar/simple";
import { ProjectSubtitle } from "../../../components/project";
import Colors from "../../../constants/colors";

const id = "golfquest";
const shortDescription = "A golf adventure game on Roblox, out now in pre-release";

/** The banner follows the PageHeader entrance (spec §5.4) */
const FIRST_BLOCK_DELAY_MS = 420;
/** ms between a section's heading and its text */
const CONTENT_STAGGER_MS = 90;
/** On tall screens the sections are on screen at load: they queue behind the banner */
const ABOUT_DELAY_MS = FIRST_BLOCK_DELAY_MS + STAGGER.block;
const FEATURES_DELAY_MS = ABOUT_DELAY_MS + 2 * CONTENT_STAGGER_MS;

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

const Golfquest: React.FC = () => {
  useVeil({ intensity: 0.85, dimTo: 0.72, motion: "live", warm: 0.2, heroBoost: false });
  const entering = useEntering();

  return (
    <PageWrapper>
      <SimpleNavbar backRoute="/games" />
      <PageHeader
        title="Golfquest"
        annotation={GOLFQUEST.status}
        lede={`${shortDescription}.`}
        actions={
          <>
            <RobloxMark
              role="img"
              aria-label="Roblox"
              style={{
                WebkitMaskImage: `url(${RobloxLogo.src})`,
                maskImage: `url(${RobloxLogo.src})`,
              }}
            />
            <GameBadge $tone="mint">Golf</GameBadge>
            <GameBadge $tone="rose">Adventure</GameBadge>
            <Button
              href={GOLFQUEST.url}
              external
              target="_blank"
              rel="noopener"
              trailing="external"
            >
              {GOLFQUEST.playLabel}
            </Button>
          </>
        }
      />

      <MainContent id={id}>
        <FadeUp immediate delay={FIRST_BLOCK_DELAY_MS} variant="lift">
          <Banner>
            <Image
              src={GolfquestBanner}
              alt="Golfquest"
              fill
              sizes="(max-width: 1100px) 100vw, 1100px"
              style={{ objectFit: "cover" }}
              priority
            />
          </Banner>
        </FadeUp>

        <ContentGroup
          forwardedAs="section"
          stagger={CONTENT_STAGGER_MS}
          baseDelay={entering ? ABOUT_DELAY_MS : 0}
        >
          <ContentHeader>Golf meets adventure</ContentHeader>
          <ContentText>
            Golfquest is a golf adventure I&apos;m building on Roblox: precise shots, wide courses
            and a few secrets tucked into the rough. It&apos;s in pre-release now, so you can{" "}
            <a href={GOLFQUEST.url} target="_blank" rel="noopener">
              play Golfquest on Roblox
            </a>{" "}
            today and help shape it before full launch.
          </ContentText>
        </ContentGroup>

        <ContentGroup
          forwardedAs="section"
          stagger={CONTENT_STAGGER_MS}
          baseDelay={entering ? FEATURES_DELAY_MS : 0}
        >
          <ContentHeader>Features</ContentHeader>
          <ContentText>
            Refined physics and controls for an authentic golf experience. Explore diverse
            environments, play with friends, compete on leaderboards, and unlock cosmetics to
            personalize your player.
          </ContentText>
        </ContentGroup>

        <ContentGroup forwardedAs="section" stagger={CONTENT_STAGGER_MS}>
          <ContentHeader>Play the pre-release</ContentHeader>
          <ContentText>
            Things will change, break and get better every week. Jump in, tell me what feels off,
            and come hang out in the Discord while it grows.
          </ContentText>
          <PlayRow>
            <Button
              href={GOLFQUEST.url}
              external
              target="_blank"
              rel="noopener"
              trailing="external"
            >
              {GOLFQUEST.playLabel}
            </Button>
            <Button variant="ghost" href="/learn/golfquest-code" trailing="arrow">
              how it&apos;s built
            </Button>
          </PlayRow>
        </ContentGroup>
      </MainContent>

      <PageFooter />

      <Head>
        <title>Golfquest | Nevulo</title>
        <meta
          name="description"
          content="Golfquest is a golf adventure game on Roblox, playable now in pre-release. Explore unique courses, master golf mechanics, and compete with friends."
        />
        <meta property="og:title" content="Golfquest | Nevulo" />
        <meta
          property="og:description"
          content="A golf adventure game on Roblox combining precision golf with exploration and multiplayer fun. Play the pre-release now."
        />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="Nevulo" />
        <meta
          property="og:image"
          content="https://nev.so/api/og?title=Golfquest&subtitle=Roblox%20Golf%20Adventure%20Game"
        />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Golfquest | Nevulo" />
        <meta
          name="twitter:description"
          content="A golf adventure game on Roblox. Play the pre-release now."
        />
        <meta
          name="twitter:image"
          content="https://nev.so/api/og?title=Golfquest&subtitle=Roblox%20Golf%20Adventure%20Game"
        />
        <link rel="canonical" href="https://nev.so/games/golfquest" />
        <script
          type="application/ld+json"
          // biome-ignore lint/security/noDangerouslySetInnerHtml: static JSON-LD
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "VideoGame",
              name: "Golfquest",
              description: shortDescription,
              url: "https://nev.so/games/golfquest",
              sameAs: [GOLFQUEST.url],
              gamePlatform: "Roblox",
              genre: ["Sports", "Adventure"],
              playMode: ["SinglePlayer", "MultiPlayer"],
              author: {
                "@type": "Person",
                name: "Blake Ward",
                alternateName: "Nevulo",
                url: "https://nev.so",
              },
              offers: { "@type": "Offer", price: "0", priceCurrency: "USD", url: GOLFQUEST.url },
            }),
          }}
        />
      </Head>
    </PageWrapper>
  );
};

export const GolfquestPreview = () => {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
      <AnimatedContainer>
        <PreviewTitle>Golfquest</PreviewTitle>
      </AnimatedContainer>
      <AnimatedContainer>
        <ProjectSubtitle
          style={{
            zIndex: 2,
            fontSize: "20px",
            fontWeight: 600,
            lineHeight: 1.4,
          }}
          color={Colors.WHITE}
        >
          {shortDescription}
        </ProjectSubtitle>
      </AnimatedContainer>
    </div>
  );
};

// Styled Components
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

/** The Roblox wordmark as a mask, so it takes the ink colour in both modes */
const RobloxMark = styled.span`
  display: inline-block;
  width: 92px;
  height: 17px;
  margin-right: 6px;
  background: var(--ink-muted);
  -webkit-mask-position: center;
  mask-position: center;
  -webkit-mask-size: contain;
  mask-size: contain;
  -webkit-mask-repeat: no-repeat;
  mask-repeat: no-repeat;

  @media (forced-colors: active) {
    background: CanvasText;
  }
`;

type BadgeTone = "mint" | "rose";

/* §7.5 pastel pills; mint has no token, so its two spec values live here */
const GameBadge = styled.span<{ $tone: BadgeTone }>`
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

  ${(p) =>
    p.$tone === "mint"
      ? `
    color: var(--mint);
    background: rgba(159, 227, 199, 0.14);

    [data-theme="light"] & {
      color: var(--mint);
      background: rgba(30, 107, 82, 0.1);
    }
  `
      : `
    color: var(--rose);
    background: color-mix(in srgb, var(--rose-fill) 14%, transparent);
  `}
`;

const Banner = styled.div`
  position: relative;
  width: 100%;
  aspect-ratio: 21 / 9;
  border-radius: var(--r-lg);
  overflow: hidden;
  background: var(--bg-deep);
  border: 1px solid var(--surface-border);
  box-shadow: var(--surface-shadow);

  @media (max-width: 640px) {
    aspect-ratio: 16 / 10;
    border-radius: var(--r-md);
  }
`;

const ContentGroup = styled(FadeUpGroup)`
  max-width: var(--col-prose);
  margin-top: clamp(48px, 6vw, 72px);
`;

/* the H3 recipe (spec §3.3) on a semantic h2 */
const ContentHeader = styled.h2`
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

const PlayRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 18px;
`;

const ContentText = styled.p`
  margin: 0;
  font-family: var(--font-sans);
  font-size: clamp(16px, 0.2vw + 15.3px, 17.5px);
  letter-spacing: -0.003em;
  line-height: 1.65;
  color: var(--ink-muted);
`;

const PreviewTitle = styled.h3`
  font-family: var(--font-sans);
  font-weight: 800;
  font-size: 36px;
  color: ${Colors.WHITE};
  margin: 0;
  text-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
`;

export default Golfquest;
