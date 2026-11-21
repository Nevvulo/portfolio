import type { Metadata } from "next";
import { NotFound } from "@/components/editorial/NotFound";

export const metadata: Metadata = {
  title: "Not found",
};

/** Every unmatched URL (the App Router shadows pages/404.tsx outside /404) */
export default function NotFoundPage() {
  return <NotFound />;
}
