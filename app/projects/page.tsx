import type { Metadata } from "next";
import { getAllPublicSoftware } from "@/src/db/queries/software";
import ProjectsPage from "./ProjectsPage";

export const metadata: Metadata = {
  title: "Projects",
  description: "Games, tools, apps, and libraries built by Blake (Nevulo).",
  openGraph: {
    title: "Projects | Nevulo",
    description: "Games, tools, apps, and libraries built by Blake.",
    url: "https://nev.so/projects",
  },
};

export const revalidate = 120;

export default async function Page() {
  const software = await getAllPublicSoftware().catch(() => []);
  return <ProjectsPage software={software} />;
}
