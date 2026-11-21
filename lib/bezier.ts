/**
 * CSS easing evaluation in JS — for animations driven from rAF loops (the lava
 * veil's bloom) that must follow exactly the same curves as the CSS and WAAPI
 * animations around them.
 *
 * `cubicBezier` is the classic UnitBezier solver (as in WebKit/Blink): Newton
 * iterations on x(t), falling back to bisection where the slope flattens.
 */

export type EasingFunction = (progress: number) => number;

const NEWTON_ITERATIONS = 8;
const NEWTON_EPSILON = 1e-6;
const BISECTION_ITERATIONS = 24;

/** Solver for `cubic-bezier(x1, y1, x2, y2)`. Input progress is clamped to 0..1;
    the output may overshoot (e.g. `--ease-petal`). */
export function cubicBezier(x1: number, y1: number, x2: number, y2: number): EasingFunction {
  // Linear curves need no solving
  if (x1 === y1 && x2 === y2) return (p) => Math.min(1, Math.max(0, p));

  // Polynomial coefficients for x(t) and y(t), with P0 = (0,0) and P3 = (1,1)
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;

  const sampleX = (t: number) => ((ax * t + bx) * t + cx) * t;
  const sampleY = (t: number) => ((ay * t + by) * t + cy) * t;
  const slopeX = (t: number) => (3 * ax * t + 2 * bx) * t + cx;

  const solveT = (x: number) => {
    let t = x;
    for (let i = 0; i < NEWTON_ITERATIONS; i++) {
      const error = sampleX(t) - x;
      if (Math.abs(error) < NEWTON_EPSILON) return t;
      const slope = slopeX(t);
      if (Math.abs(slope) < NEWTON_EPSILON) break;
      t -= error / slope;
    }
    let lo = 0;
    let hi = 1;
    t = x;
    for (let i = 0; i < BISECTION_ITERATIONS; i++) {
      const value = sampleX(t);
      if (Math.abs(value - x) < NEWTON_EPSILON) return t;
      if (value < x) lo = t;
      else hi = t;
      t = (lo + hi) / 2;
    }
    return t;
  };

  return (p) => {
    if (p <= 0) return 0;
    if (p >= 1) return 1;
    return sampleY(solveT(p));
  };
}

const KEYWORDS: Record<string, readonly [number, number, number, number]> = {
  linear: [0, 0, 1, 1],
  ease: [0.25, 0.1, 0.25, 1],
  "ease-in": [0.42, 0, 1, 1],
  "ease-out": [0, 0, 0.58, 1],
  "ease-in-out": [0.42, 0, 0.58, 1],
};

const BEZIER_RE = /^cubic-bezier\(\s*([^,]+),\s*([^,]+),\s*([^,]+),\s*([^)]+)\)$/i;
const cache = new Map<string, EasingFunction>();

/**
 * Parse a CSS easing — `cubic-bezier(…)` or one of the keyword curves — into a
 * function. Results are cached per string. Anything unparseable (including an
 * x outside 0..1, which CSS rejects too) falls back to linear.
 */
export function parseCssEasing(css: string): EasingFunction {
  const key = css.trim().toLowerCase();
  const cached = cache.get(key);
  if (cached) return cached;

  let points: readonly number[] | undefined = KEYWORDS[key];
  if (!points) {
    const match = BEZIER_RE.exec(key);
    const parsed = match?.slice(1, 5).map(Number);
    if (parsed?.every(Number.isFinite)) points = parsed;
  }
  const [x1 = 0, y1 = 0, x2 = 1, y2 = 1] = points ?? [];
  const valid = points && x1 >= 0 && x1 <= 1 && x2 >= 0 && x2 <= 1;
  const easing = valid ? cubicBezier(x1, y1, x2, y2) : cubicBezier(0, 0, 1, 1);
  cache.set(key, easing);
  return easing;
}
