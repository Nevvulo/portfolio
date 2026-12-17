import type { Metadata } from "next";
import SupportPage from "./SupportPage";

const DESCRIPTION =
  "Support my work and become a Super Legend! Help me create more content and open source projects.";
const OG_IMAGE = "/api/og?title=Support&subtitle=Become%20a%20Super%20Legend";

// Same tags the Pages Router version set by hand. Lives in the App Router so
// the nav's "donate" link is a client transition, not a full document load.
export const metadata: Metadata = {
  title: { absolute: "Support | Nevulo" },
  description: DESCRIPTION,
  alternates: { canonical: "/support" },
  openGraph: {
    type: "website",
    locale: "en_US",
    siteName: "Nevulo",
    title: "Support | Nevulo",
    description: DESCRIPTION,
    url: "/support",
    images: [{ url: OG_IMAGE, width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Support | Nevulo",
    description: "Support my work and become a Super Legend!",
    images: [OG_IMAGE],
  },
};

export default function Page() {
  return <SupportPage />;
}
