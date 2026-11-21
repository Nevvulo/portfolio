/**
 * Flags the head boot script (`lib/theme-boot.ts`) checks before its
 * failsafes strip the pre-hydration classes from <html>.
 */
interface Window {
  /** Set by the FadeUp module once it has initialised (keeps `reveal-ready`) */
  __nevReveal?: boolean;
  /** Set by HomePage once the intro has taken over (keeps `intro-pending` / `intro-soft`) */
  __nevIntro?: boolean;
}
