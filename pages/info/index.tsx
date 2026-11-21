import Head from "next/head";
import styled from "styled-components";
import { Masthead } from "@/components/about/Masthead";
import { SayHi } from "@/components/about/SayHi";
import { ChapterDivider } from "@/components/about/typography";
import { WhatIDo } from "@/components/about/WhatIDo";
import { WhatILike } from "@/components/about/WhatILike";
import { WhoIAm } from "@/components/about/WhoIAm";
import { Colophon } from "@/components/editorial/Colophon";
import { SimpleNavbar } from "@/components/navbar/simple";
import { useVeil } from "@/lib/veil-store";

/**
 * /info — "a feature story, not a dashboard" (spec §9). One editorial column:
 * the masthead, then four chapters split by sparkle dividers (who i am, what
 * i like, what i do, say hi), then the colophon. The lava runs bright and a
 * touch warm here (spec §10.2).
 */
export default function Info() {
  useVeil({ intensity: 0.9, dimTo: 0.72, motion: "live", warm: 0.15, heroBoost: false });

  return (
    <PageWrapper>
      {/* no title: the masthead H1 is the page's only title */}
      <SimpleNavbar />

      <MainContent>
        <Masthead />
        <ChapterDivider />
        <WhoIAm />
        <ChapterDivider />
        <WhatILike />
        <ChapterDivider />
        <WhatIDo />
        <ChapterDivider />
        <SayHi />
      </MainContent>

      <ColophonSlot>
        <Colophon />
      </ColophonSlot>

      <Head key="info">
        <title>Info | Nevulo</title>
        <meta
          name="description"
          content="Blake (nevulo) is a Melbourne software engineer and drum & bass producer. Here's who I am, what I do and how to say hi."
        />
        <meta property="og:title" content="Info | Nevulo" />
        <meta
          property="og:description"
          content="Software engineer and drum & bass producer based in Melbourne, Australia."
        />
        <meta property="og:url" content="https://nev.so/info" />
        <meta property="og:site_name" content="Nevulo" />
        <meta
          property="og:image"
          content="https://nev.so/api/og?title=Info&subtitle=Software%20Engineer%20%7C%20Melbourne%2C%20Australia"
        />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Info | Nevulo" />
        <meta
          name="twitter:description"
          content="Software engineer based in Melbourne, Australia."
        />
        <meta
          name="twitter:image"
          content="https://nev.so/api/og?title=Info&subtitle=Software%20Engineer%20%7C%20Melbourne%2C%20Australia"
        />
      </Head>
    </PageWrapper>
  );
}

/* No background of its own: the site-wide lava veil shows through (spec §4.1) */
const PageWrapper = styled.div`
  position: relative;
  display: flex;
  flex-direction: column;
  width: 100%;
  min-height: 100vh;
  /* the marquee bleeds to 100vw; never let that become a sideways scroll */
  overflow-x: clip;
`;

const MainContent = styled.main`
  flex: 1;
  width: min(100% - 2 * var(--gutter), var(--col-wide));
  margin: 0 auto;
`;

const ColophonSlot = styled.div`
  margin-top: clamp(64px, 8vw, 104px);
`;
