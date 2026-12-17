import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { pageMeta } from "@/lib/seo";
import {
  getProjectsByTimeline,
  getRolesByKeys,
  getTechnologiesByKeys,
  getTimelineYears,
} from "@/src/db/queries/projects";
import { getAllPublicSoftware } from "@/src/db/queries/software";
import type { Project, Software } from "@/src/db/types";
import WorkPage from "./WorkPage";

export const metadata: Metadata = pageMeta({
  title: "Work",
  description:
    "Blake's work history: a timeline of roles and projects across fintech, digital banking and edtech.",
  path: "/work",
});

/**
 * /work stays dark in both colour modes (spec §10.3), so the browser chrome
 * stays plum too instead of the root layout's cream light-mode colour.
 */
export const viewport: Viewport = {
  themeColor: "#140b17",
};

export const revalidate = 120;

export default async function Page() {
  const [projects, timelineYears, software] = await Promise.all([
    getProjectsByTimeline().catch((): Project[] => []),
    getTimelineYears().catch((): number[] => []),
    getAllPublicSoftware().catch((): Software[] => []),
  ]);

  // Pre-fetch all technologies and roles used by projects
  const allTechKeys = [...new Set(projects.flatMap((p) => (p.technologies as string[]) || []))];
  const allRoleKeys = [...new Set(projects.flatMap((p) => (p.roles as string[]) || []))];

  const [technologies, roles] = await Promise.all([
    getTechnologiesByKeys(allTechKeys).catch(() => []),
    getRolesByKeys(allRoleKeys).catch(() => []),
  ]);

  return (
    <Suspense>
      <WorkPage
        projects={projects}
        timelineYears={timelineYears}
        technologies={technologies}
        roles={roles}
        software={software}
      />
    </Suspense>
  );
}
