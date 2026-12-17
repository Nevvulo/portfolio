/**
 * YouTube upload notifications via the PubSubHubbub (WebSub) hub.
 *
 * Subscribing asks the hub to verify our callback with a GET (handled in
 * pages/api/webhooks/youtube.ts), which is where the lease expiry is stored.
 * Leases expire after a few days, so the admin page shows when to renew.
 */
import type { PostVisibility, YouTubeSettings } from "@/src/db/types";

const HUB_URL = "https://pubsubhubbub.appspot.com/subscribe";
/** The hub may grant less; the verification GET carries the real lease. */
const REQUESTED_LEASE_SECONDS = 10 * 24 * 60 * 60;
const CHANNEL_ID = /^UC[\w-]{22}$/;
const VISIBILITIES: readonly PostVisibility[] = ["public", "members", "tier1", "tier2"];

export function isYouTubeChannelId(value: unknown): value is string {
  return typeof value === "string" && CHANNEL_ID.test(value);
}

export function youtubeTopic(channelId: string): string {
  return `https://www.youtube.com/xml/feeds/videos.xml?channel_id=${encodeURIComponent(channelId)}`;
}

/** Keep only known, well-typed fields from client input. */
export function parseYouTubeSettings(input: unknown): YouTubeSettings {
  const data = (input ?? {}) as Record<string, unknown>;
  const out: YouTubeSettings = {};
  if (typeof data.channelId === "string") out.channelId = data.channelId.trim();
  if (typeof data.autoPublish === "boolean") out.autoPublish = data.autoPublish;
  if (Array.isArray(data.defaultLabels)) {
    out.defaultLabels = data.defaultLabels
      .filter((label): label is string => typeof label === "string")
      .map((label) => label.trim().slice(0, 50))
      .filter(Boolean)
      .slice(0, 20);
  }
  if (VISIBILITIES.includes(data.defaultVisibility as PostVisibility)) {
    out.defaultVisibility = data.defaultVisibility as PostVisibility;
  }
  return out;
}

/** Lease expiry in ms since epoch, or undefined when the hub sent no usable lease. */
export function leaseExpiry(leaseSeconds: unknown, now = Date.now()): number | undefined {
  const seconds = Number(leaseSeconds);
  return Number.isFinite(seconds) && seconds > 0 ? now + seconds * 1000 : undefined;
}

export async function requestYouTubeSubscription(channelId: string): Promise<void> {
  const secret = process.env.YOUTUBE_WEBHOOK_SECRET;
  if (!secret) throw new Error("YOUTUBE_WEBHOOK_SECRET is not set");
  if (!isYouTubeChannelId(channelId)) throw new Error("Invalid YouTube channel ID");

  const origin = (process.env.NEXT_PUBLIC_URL || "https://nev.so").trim().replace(/\/+$/, "");
  const res = await fetch(HUB_URL, {
    method: "POST",
    body: new URLSearchParams({
      "hub.callback": `${origin}/api/webhooks/youtube`,
      "hub.topic": youtubeTopic(channelId),
      "hub.mode": "subscribe",
      "hub.verify": "async",
      "hub.secret": secret,
      "hub.lease_seconds": String(REQUESTED_LEASE_SECONDS),
    }),
    signal: AbortSignal.timeout(10_000),
  });
  // 202: accepted, verification GET follows. 204: verified synchronously.
  if (res.status !== 202 && res.status !== 204) {
    const detail = (await res.text()).slice(0, 200);
    throw new Error(`YouTube hub refused the subscription (${res.status}): ${detail}`);
  }
}
