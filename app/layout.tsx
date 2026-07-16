import type { Metadata } from "next";
import { Suspense } from "react";
import StyledComponentsRegistry from "./registry";
import Providers from "./providers";
import { NavigationProgress } from "./NavigationProgress";
import "@/styles/globals.css";
import "@/pages/nprogress.css";

const SITE_DESCRIPTION =
  "Nevulo is Blake — a Melbourne-based software engineer, producer and artist building exceptional digital experiences. Software, games, articles, music and a community to match.";

export const metadata: Metadata = {
  title: {
    default: "Nevulo",
    template: "%s | Nevulo",
  },
  description: SITE_DESCRIPTION,
  metadataBase: new URL("https://nev.so"),
  applicationName: "Nevulo",
  authors: [{ name: "Blake", url: "https://nev.so" }],
  creator: "Nevulo",
  keywords: [
    "Nevulo",
    "Blake",
    "software engineer",
    "Melbourne",
    "producer",
    "DJ",
    "artist",
    "games",
    "articles",
    "developer community",
  ],
  robots: { index: true, follow: true },
  alternates: {
    canonical: "https://nev.so",
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://nev.so",
    siteName: "Nevulo",
    title: "Nevulo",
    description: SITE_DESCRIPTION,
    images: [
      {
        url: "/api/og",
        width: 1200,
        height: 630,
        alt: "Nevulo — skull mark",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Nevulo",
    description: SITE_DESCRIPTION,
    images: ["/api/og"],
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "48x48" },
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: "/apple-touch-icon.png",
  },
  other: {
    "theme-color": "#100d1b",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Google Fonts */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Fira+Code:wght@400;500;600&family=Fraunces:ital,opsz,wght@0,9..144,300..700;1,9..144,300..700&family=Inter:wght@300;400;500;600;700;800&family=Playfair+Display:wght@400;700;800;900&family=Stack+Sans+Text:wght@200..700&family=Roboto+Condensed:wght@700&family=Work+Sans:wght@800&family=Protest+Revolution&family=Sixtyfour:BLED,SCAN@0..100,0..100&display=swap"
          rel="stylesheet"
        />
        <link rel="me" href="https://lounge.nev.so/@nevulo" />
        <link rel="me" href="https://github.com/Nevvulo" />
      </head>
      <body>
        <StyledComponentsRegistry>
          <Providers>
            <Suspense>
              <NavigationProgress />
            </Suspense>
            <div id="scroll-container">{children}</div>
          </Providers>
        </StyledComponentsRegistry>
      </body>
    </html>
  );
}
