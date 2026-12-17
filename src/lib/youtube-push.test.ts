import { describe, expect, test } from "bun:test";
import {
  isYouTubeChannelId,
  leaseExpiry,
  parseYouTubeSettings,
  youtubeTopic,
} from "./youtube-push";

const CHANNEL = "UCabcdefghijklmnopqrstuv";

describe("youtube push helpers", () => {
  test("validates channel IDs", () => {
    expect(isYouTubeChannelId(CHANNEL)).toBe(true);
    expect(isYouTubeChannelId("UCshort")).toBe(false);
    expect(isYouTubeChannelId(`${CHANNEL}&x=1`)).toBe(false);
    expect(isYouTubeChannelId(42)).toBe(false);
  });

  test("builds the feed topic", () => {
    expect(youtubeTopic(CHANNEL)).toBe(
      `https://www.youtube.com/xml/feeds/videos.xml?channel_id=${CHANNEL}`,
    );
  });

  test("keeps only known, well-typed settings", () => {
    expect(
      parseYouTubeSettings({
        channelId: ` ${CHANNEL} `,
        autoPublish: "yes",
        defaultLabels: ["video", 3, "  ", "x".repeat(80)],
        defaultVisibility: "everyone",
        subscriptionExpiresAt: 1,
      }),
    ).toEqual({ channelId: CHANNEL, defaultLabels: ["video", "x".repeat(50)] });
    expect(parseYouTubeSettings(null)).toEqual({});
  });

  test("computes lease expiry only from a positive lease", () => {
    expect(leaseExpiry("432000", 1000)).toBe(1000 + 432000 * 1000);
    expect(leaseExpiry(undefined, 1000)).toBeUndefined();
    expect(leaseExpiry("-5", 1000)).toBeUndefined();
  });
});
