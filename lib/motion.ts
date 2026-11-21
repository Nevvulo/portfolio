/** Runtime motion helpers shared by client code. */

const REDUCED = "(prefers-reduced-motion: reduce)";

/** True when the visitor has asked for reduced motion (false on the server) */
export function reducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia(REDUCED).matches;
}

/** `behavior` for scrollTo / scrollIntoView: instant under reduced motion */
export function scrollBehavior(): ScrollBehavior {
  return reducedMotion() ? "auto" : "smooth";
}
