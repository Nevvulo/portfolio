import type { Metadata } from "next";
import { Suspense } from "react";
import { getProjectsByTimeline, getTimelineYears, getTechnologiesByKeys, getRolesByKeys } from "@/src/db/queries/projects";
import type { Project } from "@/src/db/types";
import WorkPage from "./WorkPage";

export const metadata: Metadata = {
  title: "Work",
  description: "Blake's work history — a timeline of roles and projects across fintech, digital banking, and edtech.",
  openGraph: {
    title: "Work | Nevulo",
    description: "Blake's work history — a timeline of roles and projects.",
    url: "https://nev.so/work",
  },
};

export const revalidate = 120;

export default async function Page() {
  const [projects, timelineYears] = await Promise.all([
    getProjectsByTimeline().catch((): Project[] => []),
    getTimelineYears().catch((): number[] => []),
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
      />
    </Suspense>
  );
}
