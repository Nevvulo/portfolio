import { useEffect } from "react";
import { EASE } from "@/constants/motion";
import { type EasingFunction, parseCssEasing } from "@/lib/bezier";

/**
 * Module store for the site-wide lava veil (components/backgrounds/LavaVeil).
 *
 * Pages describe how the veil should feel with `useVeil`; the homepage intro
 * drives its "bloom" with `veilStore.bloom`. LavaVeil reads both every frame,
 * so nothing here renders or schedules frames of its own.
 */

export type VeilMotion = "live" | "still";

export interface VeilSettings {
  /** 0..1; 0 pauses the loop */
  intensity: number;
  /** multiplier reached at 0.9 viewport of scroll */
  dimTo: number;
  motion: VeilMotion;
  /** 0..1, or smoothstep(0.55, 0.95, docProgress) */
  warm: number | "scroll";
  /** a warm ball that follows the pointer (and Magnetize latches) */
  cursor: boolean;
  /** home only: hero luma caps, relaxing to the body caps as the hero scrolls away */
  heroBoost: boolean;
}

export const VEIL_DEFAULTS: VeilSettings = Object.freeze({
  intensity: 0.5,
  dimTo: 0.8,
  motion: "still",
  warm: 0,
  cursor: false,
  heroBoost: false,
});

export interface BloomOptions {
  /** viewport CSS px, read every frame — the bloom can follow a moving element */
  origin: () => { x: number; y: number };
  durationMs: number;
  /** default 0; the veil holds flat (bloom 0) during the delay */
  delayMs?: number;
  /** CSS cubic-bezier, default EASE.silk (evaluated by lib/bezier.ts) */
  easing?: string;
}

export interface BloomHandle {
  /** Resolves when the bloom ends: completed, finished, cancelled or superseded. Never rejects. */
  finished: Promise<void>;
  setPlaybackRate(rate: number): void;
  /** Jump to the end: the veil is fully bloomed. */
  finish(): void;
  /** Abandon the bloom: the veil returns to its resting (fully bloomed) state. */
  cancel(): void;
}

interface BloomState {
  readonly origin: () => { x: number; y: number };
  readonly durationMs: number;
  readonly delayMs: number;
  readonly ease: EasingFunction;
  /** local time (ms, includes the delay) = localAtAnchor + (now − anchorAt) × rate */
  anchorAt: number;
  localAtAnchor: number;
  rate: number;
  lastOrigin: { x: number; y: number } | null;
  timer: ReturnType<typeof setTimeout> | undefined;
  readonly resolve: () => void;
}

/** With no `bloom()` call this soon after an intro-pending load, the veil blooms on its own */
const INTRO_FAILSAFE_MS = 2500;
const INTRO_FAILSAFE_BLOOM_MS = 1000;

const RESTING = Object.freeze({ value: 1, origin: null });
const HELD = Object.freeze({ value: 0, origin: null });

let settings: VeilSettings = { ...VEIL_DEFAULTS };
const listeners = new Set<() => void>();
let active: BloomState | null = null;
let held = false;
let holdTimer: ReturnType<typeof setTimeout> | undefined;

const now = () => performance.now();

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  );
}

function notify() {
  for (const listener of [...listeners]) listener();
}

function localTime(state: BloomState): number {
  return state.localAtAnchor + (now() - state.anchorAt) * state.rate;
}

function progressOf(state: BloomState, local: number): number {
  if (state.durationMs <= 0) return local >= state.delayMs ? 1 : 0;
  return Math.min(1, Math.max(0, (local - state.delayMs) / state.durationMs));
}

/** End a bloom (whatever the reason) and leave the veil at rest */
function settle(state: BloomState) {
  clearTimeout(state.timer);
  state.timer = undefined;
  state.resolve();
  if (active === state) {
    active = null;
    notify();
  }
}

/** Resolve `finished` on time even when no frame reads the bloom (hidden tab, no WebGL) */
function scheduleEnd(state: BloomState) {
  clearTimeout(state.timer);
  const remainingMs = (state.delayMs + state.durationMs - localTime(state)) / state.rate;
  state.timer = setTimeout(() => {
    if (progressOf(state, localTime(state)) >= 1) settle(state);
    else scheduleEnd(state);
  }, Math.max(0, remainingMs) + 1);
}

function readOrigin(state: BloomState): { x: number; y: number } | null {
  try {
    const origin = state.origin();
    if (Number.isFinite(origin.x) && Number.isFinite(origin.y))
      state.lastOrigin = { x: origin.x, y: origin.y };
  } catch {
    // The origin's source (e.g. a finished stage animation) may be gone; keep the last good point
  }
  return state.lastOrigin;
}

function releaseHold() {
  held = false;
  clearTimeout(holdTimer);
  holdTimer = undefined;
}

const RESOLVED_HANDLE: BloomHandle = Object.freeze({
  finished: Promise.resolve(),
  setPlaybackRate() {},
  finish() {},
  cancel() {},
});

export const veilStore = {
  getSettings(): VeilSettings {
    return settings;
  },

  set(partial: Partial<VeilSettings>): void {
    let changed = false;
    const next = { ...settings };
    for (const key of Object.keys(partial) as (keyof VeilSettings)[]) {
      const value = partial[key];
      if (value === undefined || next[key] === value) continue;
      (next as Record<keyof VeilSettings, unknown>)[key] = value;
      changed = true;
    }
    if (!changed) return;
    settings = next;
    notify();
  },

  reset(): void {
    veilStore.set(VEIL_DEFAULTS);
  },

  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },

  bloom(opts: BloomOptions): BloomHandle {
    releaseHold();
    if (prefersReducedMotion()) {
      if (active) settle(active);
      return RESOLVED_HANDLE;
    }

    let resolve!: () => void;
    const finished = new Promise<void>((r) => {
      resolve = r;
    });
    const state: BloomState = {
      origin: opts.origin,
      durationMs: Math.max(0, opts.durationMs),
      delayMs: Math.max(0, opts.delayMs ?? 0),
      ease: parseCssEasing(opts.easing ?? EASE.silk),
      anchorAt: now(),
      localAtAnchor: 0,
      rate: 1,
      lastOrigin: null,
      timer: undefined,
      resolve,
    };

    // A newer bloom supersedes the running one (its promise still resolves)
    const previous = active;
    active = state;
    if (previous) settle(previous);
    readOrigin(state);
    scheduleEnd(state);
    notify();

    return {
      finished,
      setPlaybackRate(rate: number) {
        if (active !== state || !(rate > 0) || rate === state.rate) return;
        state.localAtAnchor = localTime(state);
        state.anchorAt = now();
        state.rate = rate;
        scheduleEnd(state);
      },
      finish() {
        settle(state);
      },
      cancel() {
        settle(state);
      },
    };
  },

  getBloom(): { value: number; origin: { x: number; y: number } | null } {
    if (active) {
      const state = active;
      const local = localTime(state);
      const progress = progressOf(state, local);
      if (progress >= 1) {
        settle(state);
        return RESTING;
      }
      return { value: local < state.delayMs ? 0 : state.ease(progress), origin: readOrigin(state) };
    }
    return held ? HELD : RESTING;
  },
};

/**
 * Describe the veil for the current page: applied on mount (merged over
 * VEIL_DEFAULTS), restored to the defaults on unmount.
 */
export function useVeil(partial: Partial<VeilSettings>): void {
  const { intensity, dimTo, motion, warm, cursor, heroBoost } = partial;

  useEffect(() => {
    const next: VeilSettings = { ...VEIL_DEFAULTS };
    if (intensity !== undefined) next.intensity = intensity;
    if (dimTo !== undefined) next.dimTo = dimTo;
    if (motion !== undefined) next.motion = motion;
    if (warm !== undefined) next.warm = warm;
    if (cursor !== undefined) next.cursor = cursor;
    if (heroBoost !== undefined) next.heroBoost = heroBoost;
    veilStore.set(next);
    return () => veilStore.reset();
  }, [intensity, dimTo, motion, warm, cursor, heroBoost]);
}

// The homepage boot script marks an intro visit with `html.intro-pending`. This
// module is evaluated before HomePage (which imports it) can clear that class,
// so the veil holds flat — matching the intro's plate — until the intro calls
// `bloom()`, or blooms by itself if that never happens.
if (
  typeof document !== "undefined" &&
  document.documentElement.classList.contains("intro-pending") &&
  !prefersReducedMotion()
) {
  held = true;
  holdTimer = setTimeout(() => {
    if (!held) return;
    veilStore.bloom({
      origin: () => ({ x: window.innerWidth / 2, y: window.innerHeight / 2 }),
      durationMs: INTRO_FAILSAFE_BLOOM_MS,
    });
  }, INTRO_FAILSAFE_MS);
}
