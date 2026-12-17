import { pageMeta } from "@/lib/seo";
import type { Metadata } from "next";
import { getAllPublicSoftware } from "@/src/db/queries/software";
import ProjectsPage from "./ProjectsPage";

export const metadata: Metadata = pageMeta({
  title: "Projects",
  description: "Games, bots, apps and open-source tools built by Blake (Nevulo).",
  path: "/projects",
});

export const revalidate = 120;

export default async function Page() {
  const software = await getAllPublicSoftware().catch(() => []);
  return <ProjectsPage software={software} />;
}
