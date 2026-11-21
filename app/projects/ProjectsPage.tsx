"use client";

import { PageFooter } from "@/components/editorial/Colophon";
import styled from "styled-components";
import { PageHeader } from "@/components/editorial/PageHeader";
import { useVeil } from "@/lib/veil-store";
import type { Software } from "@/src/db/types";
import { SimpleNavbar } from "../../components/navbar/simple";
import { SoftwareGallery } from "../../components/project/software-gallery";

interface ProjectsPageProps {
  software: Software[];
}

/** The page's first content block enters after the header (spec §5.4) */
const FIRST_BLOCK_DELAY_MS = 420;

export default function ProjectsPage({ software }: ProjectsPageProps) {
  useVeil({ intensity: 0.8, dimTo: 0.72, motion: "live", warm: 0, heroBoost: false });

  return (
    <>
      <SimpleNavbar />

      <main>
        <PageHeader
          title="projects"
          lede="Games, bots, apps and open-source tools I build outside of work."
        />

        <PageBody>
          <SoftwareGallery software={software} immediate revealDelay={FIRST_BLOCK_DELAY_MS} />
        </PageBody>
      </main>

      <PageFooter />
    </>
  );
}

/* Shares the column of SiteNav and PageHeader */
const PageBody = styled.div`
  width: min(100% - 2 * var(--gutter), var(--col-wide));
  min-height: 50vh;
  margin: 0 auto;
  /* the page footer brings its own gap */
`;
