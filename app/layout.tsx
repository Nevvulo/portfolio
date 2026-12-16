import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { SCROLL_RESET_SCRIPT } from "@/lib/scroll-reset";
import { GOOGLE_FONTS_URL, NOSCRIPT_REVEAL_STYLE, THEME_BOOT_SCRIPT } from "@/lib/theme-boot";
import { NavigationProgress } from "./NavigationProgress";
import Providers from "./providers";
import StyledComponentsRegistry from "./registry";
import "@/styles/globals.css";
import "@/pages/nprogress.css";

const SITE_DESCRIPTION =
  "Nevulo is Blake: a Melbourne software engineer and drum & bass producer making software, games, articles and music, with a community to match.";

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#140b17" },
    { media: "(prefers-color-scheme: light)", color: "#fbf6f3" },
  ],
};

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
  // no site-wide canonical: each page declares its own (see lib/seo.ts)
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
        alt: "Nevulo skull mark",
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
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Theme + reveal/intro classes before first paint — must stay first */}
        {/* biome-ignore lint/security/noDangerouslySetInnerHtml: trusted static theme-boot script, must run inline before first paint */}
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />
        {/* biome-ignore lint/security/noDangerouslySetInnerHtml: trusted static no-JS reveal stylesheet */}
        <noscript dangerouslySetInnerHTML={{ __html: NOSCRIPT_REVEAL_STYLE }} />
        {/* Start reloads at the top instead of the restored scroll position */}
        {/* biome-ignore lint/security/noDangerouslySetInnerHtml: trusted static scroll-reset script */}
        <script dangerouslySetInnerHTML={{ __html: SCROLL_RESET_SCRIPT }} />
        {/* Google Fonts */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href={GOOGLE_FONTS_URL} rel="stylesheet" />
        <link rel="me" href="https://lounge.nev.so/@nevulo" />
        <link rel="me" href="https://github.com/Nevvulo" />
      </head>
      <body>
        <StyledComponentsRegistry>
          <Providers>
            <Suspense>
              <NavigationProgress />
            </Suspense>
            {/* biome-ignore lint/correctness/useUniqueElementIds: #scroll-container is a fixed id targeted by styles/globals.css */}
            <div id="scroll-container">{children}</div>
          </Providers>
        </StyledComponentsRegistry>
      </body>
    </html>
  );
}
