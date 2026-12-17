import type { DiscordWidget, DiscordWidgetSummary } from "../types/discord";

const GUILD_ID = "363516708062756886";
const WIDGET_URL = `https://discord.com/api/guilds/${GUILD_ID}/widget.json`;

// Cache Discord widget for 5 minutes to avoid redundant fetches across SSR requests
let cachedWidget: DiscordWidget | null = null;
let cacheExpiry = 0;
const CACHE_TTL_MS = 5 * 60 * 1000;
const FETCH_TIMEOUT_MS = 3000;

export async function fetchDiscordWidget(): Promise<DiscordWidget | null> {
  if (cachedWidget && Date.now() < cacheExpiry) {
    return cachedWidget;
  }

  try {
    // Time-boxed so a slow Discord API can't stall page renders or ISR
    // regeneration; on timeout this falls through to the stale cache below
    const response = await fetch(WIDGET_URL, {
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      next: { revalidate: CACHE_TTL_MS / 1000 },
    });
    if (!response.ok) {
      console.error("Failed to fetch Discord widget:", response.statusText);
      return cachedWidget; // Return stale cache if available
    }
    const data = await response.json();
    cachedWidget = data;
    cacheExpiry = Date.now() + CACHE_TTL_MS;
    return data;
  } catch (error) {
    console.error("Error fetching Discord widget:", error);
    return cachedWidget; // Return stale cache if available
  }
}

/** Trim the widget to what the home dashboard shows (see DiscordWidgetSummary). */
export function summariseDiscordWidget(
  widget: DiscordWidget | null,
  maxMembers = 8,
): DiscordWidgetSummary | null {
  if (!widget) return null;
  const members = widget.members ?? [];
  return {
    presence_count: widget.presence_count,
    member_count: members.length,
    members: members
      .slice(0, maxMembers)
      .map(({ id, username, avatar_url }) => ({ id, username, avatar_url })),
  };
}
