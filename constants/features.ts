/**
 * Site-wide switches. Flip a value here, redeploy, done.
 *
 * These are plain constants (not env vars) on purpose: they are read by both
 * client and server code, and NEXT_PUBLIC_* env vars are baked in at build
 * time anyway, so a code switch is the least surprising option.
 */
export const FEATURES = {
  /**
   * Consultancy / freelance offering. When false:
   * - the homepage consultancy section is not rendered
   * - /consultancy returns 404 and is dropped from the sitemap
   * - POST /api/consultancy/inquiry returns 404
   * - the /info "taking on freelance projects" line and "freelance" row are hidden
   */
  consultancy: true,
} as const;

/**
 * How prominently video posts are surfaced in feeds and recommendations.
 *
 * - "low":    videos sort after every non-video post in the bento order
 *             (homepage, /learn, signed-in feed) and recommendation scores for
 *             videos are cut hard. They are still published, searchable and
 *             reachable at their URLs, and /live still lists them.
 * - "normal": videos sit wherever the admin bento order puts them.
 *
 * Set back to "normal" when the new videos launch.
 */
export const VIDEO_PRIORITY: "low" | "normal" = "low";

/** Multiplier applied to a video's recommendation score */
export const VIDEO_RECOMMENDATION_WEIGHT = VIDEO_PRIORITY === "low" ? 0.05 : 0.3;
