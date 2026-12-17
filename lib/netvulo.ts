/**
 * Netvulo connection settings (server only).
 *
 * nev.so treats Netvulo as an upstream it proxies to: the supporter perks list,
 * account linking for Super Legend services, and realtime event broadcasts.
 * Any server that speaks the same `/api/v1` contract works, so point
 * NETVULO_URL at your own instance to swap it out.
 *
 *   NETVULO_URL      base URL, e.g. https://net.nev.so (no trailing slash needed)
 *   NETVULO_API_KEY  admin key, sent as X-Api-Key on admin-only routes (broadcast)
 *
 * NETVULO_API_URL is still read as a fallback for older env files.
 * With no URL configured every Netvulo feature switches itself off.
 */

function normaliseBaseUrl(raw: string | undefined): string | null {
  const value = raw?.trim();
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    return url.toString().replace(/\/+$/, "");
  } catch {
    console.warn("[netvulo] NETVULO_URL is not a valid URL, Netvulo features are disabled");
    return null;
  }
}

export const NETVULO_URL = normaliseBaseUrl(process.env.NETVULO_URL ?? process.env.NETVULO_API_URL);

export const NETVULO_API_KEY = process.env.NETVULO_API_KEY?.trim() || null;

/** Service slugs are path segments in Netvulo's API, so only allow plain slugs. */
const SERVICE_SLUG = /^[a-z0-9][a-z0-9-]{0,63}$/;

export function isValidServiceSlug(slug: unknown): slug is string {
  return typeof slug === "string" && SERVICE_SLUG.test(slug);
}

/**
 * Builds a Netvulo API URL from path segments, encoding each one. Returns null
 * when Netvulo isn't configured.
 */
export function netvuloApiUrl(...segments: string[]): string | null {
  if (!NETVULO_URL) return null;
  return `${NETVULO_URL}/api/v1/${segments.map(encodeURIComponent).join("/")}`;
}
