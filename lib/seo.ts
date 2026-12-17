import type { Metadata } from "next";

/**
 * Metadata for a static App Router page. A page-level `openGraph` or
 * `twitter` object replaces the root layout's wholesale, so every page has to
 * restate the image and card; this builds the full set from a few fields, with
 * the page's own canonical URL (resolved against `metadataBase`, nev.so).
 */
export function pageMeta({
  title,
  description,
  path,
  socialTitle,
}: {
  /** Page name; the layout's template turns it into "Title | Nevulo" */
  title?: string;
  description: string;
  /** Site-relative path, e.g. "/learn" ("/" for the homepage) */
  path: string;
  /** Title for link previews; defaults to "Title | Nevulo" */
  socialTitle?: string;
}): Metadata {
  const shareTitle = socialTitle ?? (title ? `${title} | Nevulo` : "Nevulo");
  const image = title ? `/api/og?title=${encodeURIComponent(title)}` : "/api/og";
  return {
    ...(title ? { title } : {}),
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      locale: "en_US",
      siteName: "Nevulo",
      title: shareTitle,
      description,
      url: path,
      images: [{ url: image, width: 1200, height: 630, alt: shareTitle }],
    },
    twitter: {
      card: "summary_large_image",
      title: shareTitle,
      description,
      images: [image],
    },
  };
}
