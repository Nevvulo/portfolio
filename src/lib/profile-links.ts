import type { ProfileLink } from "@/src/db/types";

const MAX_LINKS = 20;
const MAX_URL = 2048;
const MAX_TITLE = 100;
const SERVICE_KEY = /^[a-z0-9-]{1,50}$/;

/**
 * Validate client-supplied profile links before storing them. They render as
 * `<a href>` on public profiles, so only http(s) URLs are accepted.
 * Throws on anything malformed rather than silently dropping it.
 */
export function parseProfileLinks(input: unknown): ProfileLink[] {
  if (!Array.isArray(input)) throw new Error("Links must be an array");
  if (input.length > MAX_LINKS) throw new Error(`At most ${MAX_LINKS} links`);

  return input.map((raw): ProfileLink => {
    const link = (raw ?? {}) as Record<string, unknown>;
    const url = typeof link.url === "string" ? link.url.trim() : "";
    if (!isHttpUrl(url)) throw new Error("Each link needs an http(s) URL");

    if (link.type === "service") {
      if (typeof link.serviceKey !== "string" || !SERVICE_KEY.test(link.serviceKey)) {
        throw new Error("Invalid service");
      }
      return { type: "service", serviceKey: link.serviceKey, url };
    }
    if (link.type === "custom") {
      const title = typeof link.title === "string" ? link.title.trim() : "";
      if (!title || title.length > MAX_TITLE) throw new Error("Custom links need a short title");
      return { type: "custom", url, title };
    }
    throw new Error("Invalid link type");
  });
}

function isHttpUrl(value: string): boolean {
  if (!value || value.length > MAX_URL) return false;
  try {
    const { protocol } = new URL(value);
    return protocol === "https:" || protocol === "http:";
  } catch {
    return false;
  }
}
