/**
 * Motion tokens (spec §5.1 / §11.1). The CSS custom properties in
 * styles/tokens.css mirror these values; JS (WAAPI, framer, timers) reads them
 * from here so both sides always agree.
 */

/** CSS easing strings — for WAAPI `easing` and inline styles */
export const EASE = {
  silk: "cubic-bezier(0.16, 1, 0.3, 1)",
  petal: "cubic-bezier(0.34, 1.36, 0.64, 1)",
  veil: "cubic-bezier(0.05, 0.95, 0.12, 1)",
  leaf: "cubic-bezier(0.28, 0.62, 0.2, 1)",
  sway: "cubic-bezier(0.37, 0, 0.63, 1)",
  exit: "cubic-bezier(0.55, 0, 1, 0.45)",
  /** Apple's ease-out (the iOS sheet curve): launches fast, settles long */
  glide: "cubic-bezier(0.32, 0.72, 0, 1)",
  /** A soft spring (visualDuration 0.34s, bounce 0.2) sampled as a CSS
   *  linear() curve (--spring-dock); run it over ~530ms. Overshoots ~3.8% and
   *  settles with no visible wobble. */
  springDock:
    "linear(0, 0.072, 0.232, 0.42, 0.599, 0.749, 0.863, 0.944, 0.995, 1.024, 1.036, 1.038, 1.034, 1.028, 1.021, 1.014, 1.009, 1.004, 1)",
} as const;

/** The same curves as control-point arrays, for framer-motion transitions */
export const EASE_ARRAY = {
  silk: [0.16, 1, 0.3, 1],
  petal: [0.34, 1.36, 0.64, 1],
  veil: [0.05, 0.95, 0.12, 1],
  leaf: [0.28, 0.62, 0.2, 1],
  sway: [0.37, 0, 0.63, 1],
  exit: [0.55, 0, 1, 0.45],
  glide: [0.32, 0.72, 0, 1],
} as const;

/** Durations in ms */
export const DUR = {
  press: 120,
  micro: 200,
  hover: 320,
  petal: 520,
  reveal: 900,
  title: 1100,
  exit: 200,
} as const;

/** Stagger steps in ms; `maxSteps` caps how many steps a reveal group spreads over */
export const STAGGER = { block: 70, tight: 45, grid: 50, tiles: 40, maxSteps: 8 } as const;

/** Pop-in order for the homepage software & games tiles (§7.6) */
export const TILE_POP_ORDER = [0, 7, 3, 10, 5, 1, 8, 4, 11, 2, 9, 6] as const;

/** Fixed resting tilts for small decor objects (never random) */
export const DECOR_ROTATIONS = [-3, 2, -1, 3, -2, 1] as const;

/** Homepage intro timeline (§6) */
export const INTRO = {
  RIPPLE_START_MS: 1250,
  RIPPLE_MS_PER_PX: 0.45,
  RIPPLE_MAX_EXTRA_MS: 500,
  RIPPLE_DURATION_MS: 750,
  RIPPLE_OFFSET_PX: 14,
  SOFT_RIPPLE_START_MS: 80,
  SOFT_RIPPLE_MS_PER_PX: 0.25,
  SOFT_RIPPLE_MAX_EXTRA_MS: 300,
  SOFT_RIPPLE_DURATION_MS: 600,
  BLOOM_START_MS: 380,
  BLOOM_DURATION_MS: 1500,
  SOFT_BLOOM_DURATION_MS: 1000,
  GLINT_AT_MS: 1560,
  GLINT_MS: 600,
  /** The skull pops in as the last pills land (soft: just after the first) */
  SKULL_POP_AT_MS: 1320,
  SOFT_SKULL_POP_AT_MS: 300,
  SKULL_POP_MS: 560,
  SKULL_FADE_MS: 140,
  SPARKLE1_AT_MS: 1650,
  SPARKLE2_AT_MS: 1780,
  ANNOTATION_AT_MS: 1900,
  SKIP_PLAYBACK_RATE: 4,
} as const;
