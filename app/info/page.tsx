import type { Metadata } from "next";
import { INFO_META } from "@/constants/info";
import InfoPage from "./InfoPage";

const OG_IMAGE = `/api/og?title=Info&subtitle=${encodeURIComponent(INFO_META.ogSubtitle)}`;

// Same tags the Pages Router version set by hand. Lives in the App Router so
// navigating here from the rest of the site is a client transition, not a
// full document load.
export const metadata: Metadata = {
  title: { absolute: INFO_META.title },
  description: INFO_META.description,
  alternates: { canonical: "/info" },
  openGraph: {
    type: "website",
    locale: "en_US",
    siteName: "Nevulo",
    title: INFO_META.title,
    description: INFO_META.ogDescription,
    url: "/info",
    images: [{ url: OG_IMAGE, width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: INFO_META.title,
    description: INFO_META.twitterDescription,
    images: [OG_IMAGE],
  },
};

export default function Page() {
  return <InfoPage />;
}
