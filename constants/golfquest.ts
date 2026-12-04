/**
 * Golfquest links and launch state, in one place. Every mention on the site
 * (game page, /games, /info, footer, the /golfquest + /play short links)
 * reads from here, so the next stage (full release, Steam) is a one-file edit.
 */
export const GOLFQUEST = {
  /** The Roblox experience page */
  url: "https://www.roblox.com/games/126968622888246/Golfquest",
  /** shown as the hand-written tag/annotation */
  status: "pre-release",
  playLabel: "play on Roblox",
} as const;
