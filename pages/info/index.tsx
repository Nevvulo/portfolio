import Head from "next/head";
import { Fragment, type ComponentType } from "react";
import styled from "styled-components";
import { Masthead } from "@/components/about/Masthead";
import { SayHi } from "@/components/about/SayHi";
import { ChapterDivider } from "@/components/about/typography";
import { WhatIDo } from "@/components/about/WhatIDo";
import { WhatILike } from "@/components/about/WhatILike";
import { WhoIAm } from "@/components/about/WhoIAm";
import { Colophon } from "@/components/editorial/Colophon";
import { SimpleNavbar } from "@/components/navbar/simple";
import { INFO_META, INFO_SECTION_ORDER, INFO_SECTIONS, type InfoSectionId } from "@/constants/info";
import { useVeil } from "@/lib/veil-store";

const SECTIONS: Record<InfoSectionId, ComponentType> = {
  masthead: Masthead,
  whoIAm: WhoIAm,
  whatILike: WhatILike,
  whatIDo: WhatIDo,
  sayHi: SayHi,
};

const VISIBLE = INFO_SECTION_ORDER.filter((id) => INFO_SECTIONS[id]);

const OG_IMAGE = `https://nev.so/api/og?title=Info&subtitle=${encodeURIComponent(INFO_META.ogSubtitle)}`;

/**
 * Copy, order and visibility for every section live in constants/info.ts.
 *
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
        {VISIBLE.map((id, i) => {
          const Section = SECTIONS[id];
          return (
            <Fragment key={id}>
              {i > 0 && <ChapterDivider />}
              <Section />
            </Fragment>
          );
        })}
      </MainContent>

      <ColophonSlot>
        <Colophon />
      </ColophonSlot>

      <Head key="info">
        <title>{INFO_META.title}</title>
        <meta name="description" content={INFO_META.description} />
        <meta property="og:title" content={INFO_META.title} />
        <meta property="og:description" content={INFO_META.ogDescription} />
        <meta property="og:url" content="https://nev.so/info" />
        <meta property="og:site_name" content="Nevulo" />
        <meta property="og:image" content={OG_IMAGE} />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={INFO_META.title} />
        <meta name="twitter:description" content={INFO_META.twitterDescription} />
        <meta name="twitter:image" content={OG_IMAGE} />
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
