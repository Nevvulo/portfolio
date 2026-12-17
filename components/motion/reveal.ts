"use client";

import { type RefCallback, useCallback, useEffect, useLayoutEffect, useRef } from "react";

/**
 * The reveal engine behind FadeUp, FadeUpGroup, RiseWords, the draw-on decor
 * and every other "plays when it scrolls in" primitive (spec §5.2).
 *
 * - ONE shared IntersectionObserver for the whole page (threshold 0.15,
 *   rootMargin -8% bottom); every element fires once and is never re-hidden.
 * - End-of-document fallback: the -8% band can never reach a short last block
 *   (a colophon above 40px of padding). A 1px sentinel at the end of <body>
 *   is watched with no margin; while it is in view, every pending element in
 *   the viewport plays, since nothing can scroll any further up.
 * - Revealing adds `.is-in`; `.reveal-done` follows at delay + duration + 50ms
 *   and hands `transition` back to the component (styles/motion.css).
 * - Both classes are "sticky": a single shared MutationObserver puts them back
 *   if React rewrites the element's className on a later render.
 * - Hidden states only exist under `html.reveal-ready` (added by the head boot
 *   script), so without JS — or if this module never loads — nothing hides.
 */

export const IN_CLASS = "is-in";
export const DONE_CLASS = "reveal-done";

const THRESHOLD = 0.15;
const ROOT_MARGIN = "0px 0px -8% 0px";
/** Extra time before `.reveal-done` so the last frame has painted */
const DONE_SLACK_MS = 50;
/** Reduced motion: opacity only, 400ms linear */
export const REDUCED_REVEAL_MS = 400;

type RevealWindow = Window & { __nevReveal?: boolean };

// Module side effect (spec §5.2): tell the head-script failsafe that reveals
// are handled, so it leaves `reveal-ready` in place.
if (typeof window !== "undefined") {
  (window as RevealWindow).__nevReveal = true;
}

export interface RevealOptions {
  /** Play on mount (after two animation frames) instead of on intersection */
  immediate?: boolean;
  /**
   * Runs just before `.is-in` is added (e.g. a group writing `--rdel` on its
   * children). Returning a number sets when `.reveal-done` is added (ms);
   * otherwise `doneAfter` is used.
   */
  onReveal?: (el: Element) => number | undefined;
  /** ms after reveal at which `.reveal-done` is added; null = never */
  doneAfter?: number | null;
}

interface Pending {
  options: () => RevealOptions;
  /** Waiting on the shared observer (not on an `immediate` frame) */
  observed: boolean;
}

const pending = new Map<Element, Pending>();
/** Classes each revealed element must keep */
const sticky = new WeakMap<Element, Set<string>>();

let observer: IntersectionObserver | null = null;
let classGuard: MutationObserver | null = null;

const TAIL_ATTR = "data-reveal-tail";
let tailObserver: IntersectionObserver | null = null;
let tailSentinel: HTMLElement | null = null;
/** The end of the document is on screen: the page cannot scroll any further */
let tailInView = false;

export function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function revealArmed(): boolean {
  return (
    typeof IntersectionObserver !== "undefined" &&
    document.documentElement.classList.contains("reveal-ready")
  );
}

function getClassGuard(): MutationObserver {
  if (!classGuard) {
    classGuard = new MutationObserver((records) => {
      for (const record of records) {
        const el = record.target as Element;
        const keep = sticky.get(el);
        if (!keep) continue;
        for (const cls of keep) {
          if (!el.classList.contains(cls)) el.classList.add(cls);
        }
      }
    });
  }
  return classGuard;
}

/** Adds `cls` to `el` and keeps it there across React re-renders */
export function addStickyClass(el: Element, cls: string): void {
  el.classList.add(cls);
  const keep = sticky.get(el);
  if (keep) {
    keep.add(cls);
    return;
  }
  sticky.set(el, new Set([cls]));
  getClassGuard().observe(el, { attributes: true, attributeFilter: ["class"] });
}

/** Any part of the box is inside the viewport's height */
const onScreen = (rect: DOMRectReadOnly) => rect.bottom > 0 && rect.top < window.innerHeight;

function onIntersect(records: IntersectionObserverEntry[]) {
  for (const record of records) {
    const rootHeight = record.rootBounds?.height ?? window.innerHeight;
    // Elements taller than the viewport can never reach a 15% ratio in time
    // (a long gallery group may never reach it at all) — they play on entry.
    const crossed =
      record.isIntersecting &&
      (record.intersectionRatio >= THRESHOLD || record.boundingClientRect.height > rootHeight);
    // At the end of the document, the bottom band is as far up as it gets
    if (crossed || (tailInView && onScreen(record.boundingClientRect))) {
      reveal(record.target);
    }
  }
}

/** The end of the document came into view: play everything pending on screen */
function onTail(records: IntersectionObserverEntry[]) {
  const latest = records[records.length - 1];
  if (!latest) return;
  tailInView = latest.isIntersecting;
  if (!tailInView) return;
  for (const [el, entry] of Array.from(pending)) {
    if (entry.observed && onScreen(el.getBoundingClientRect())) reveal(el);
  }
}

/**
 * Keeps a 1px sentinel as the last thing in <body>'s flow (re-appended if a
 * re-render ever drops it) and watches it with no root margin.
 */
function ensureTail() {
  if (tailSentinel?.isConnected) return;
  tailSentinel = document.querySelector<HTMLElement>(`[${TAIL_ATTR}]`);
  if (!tailSentinel) {
    tailSentinel = document.createElement("div");
    tailSentinel.setAttribute(TAIL_ATTR, "");
    tailSentinel.setAttribute("aria-hidden", "true");
    // 1px tall, pulled up 1px: it adds nothing to the page's height
    tailSentinel.style.cssText = "display:block;height:1px;margin-top:-1px;pointer-events:none";
    document.body.appendChild(tailSentinel);
  }
  tailInView = false;
  tailObserver ??= new IntersectionObserver(onTail);
  tailObserver.disconnect();
  tailObserver.observe(tailSentinel);
}

function getObserver(): IntersectionObserver {
  if (!observer) {
    observer = new IntersectionObserver(onIntersect, {
      threshold: [0, THRESHOLD],
      rootMargin: ROOT_MARGIN,
    });
  }
  return observer;
}

function reveal(el: Element) {
  const entry = pending.get(el);
  if (!entry) return;
  pending.delete(el);
  observer?.unobserve(el);
  play(el, entry.options());
}

function play(el: Element, options: RevealOptions) {
  const returned = options.onReveal?.(el);
  addStickyClass(el, IN_CLASS);
  const doneAfter = typeof returned === "number" ? returned : options.doneAfter;
  if (doneAfter === null || doneAfter === undefined) return;
  // Not cancelled on unmount: it only adds a class, and an element that is
  // re-registered mid-reveal must still get its hand-back.
  window.setTimeout(() => addStickyClass(el, DONE_CLASS), Math.max(0, doneAfter));
}

/**
 * Registers `el` with the shared observer. Returns a cleanup that stops
 * watching it (an already revealed element is left as it is).
 */
export function registerReveal(el: Element, options: () => RevealOptions): () => void {
  if (el.classList.contains(IN_CLASS)) return () => {};

  if (!revealArmed()) {
    // No hidden state to play from (no head script, failsafe already fired,
    // or no IntersectionObserver): settle at rest straight away.
    play(el, options());
    return () => {};
  }

  const immediate = Boolean(options().immediate);
  pending.set(el, { options, observed: !immediate });

  if (immediate) {
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => reveal(el));
    });
    return () => {
      cancelAnimationFrame(frame);
      pending.delete(el);
    };
  }

  ensureTail();
  getObserver().observe(el);
  return () => {
    pending.delete(el);
    observer?.unobserve(el);
  };
}

/** Duration of a FadeUp reveal (the longest of its property transitions), ms */
export function revealDuration(variant: string | null, size: string | null): number {
  if (prefersReducedMotion()) return REDUCED_REVEAL_MS;
  if (size === "sm") return 720;
  if (variant === "bloom") return 1200;
  if (variant === "lift") return 1000;
  return 900;
}

/** `delay + duration + 50ms` for an element carrying FadeUp's data attributes */
export function doneAfterFor(el: Element, delayMs: number): number {
  return (
    delayMs +
    revealDuration(el.getAttribute("data-reveal-variant"), el.getAttribute("data-reveal-size")) +
    DONE_SLACK_MS
  );
}

export const withSlack = (ms: number) => ms + DONE_SLACK_MS;

const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

/**
 * Hook form of `registerReveal`. Options are read at reveal time, so they can
 * change between renders without re-registering; only `immediate` does.
 */
export function useReveal<T extends Element>(options: RevealOptions = {}): RefCallback<T> {
  const optionsRef = useRef(options);
  useIsoLayoutEffect(() => {
    optionsRef.current = options;
  });

  const cleanupRef = useRef<(() => void) | null>(null);
  const immediate = Boolean(options.immediate);

  return useCallback(
    (el: T | null) => {
      cleanupRef.current?.();
      cleanupRef.current = null;
      if (!el) return;
      cleanupRef.current = registerReveal(el, () => ({ ...optionsRef.current, immediate }));
    },
    [immediate],
  );
}

// ---------------------------------------------------------------------------
// Intro-choreographed scopes
// ---------------------------------------------------------------------------

const INTRO_PENDING_CLASS = "intro-pending";
/** Give up waiting this long past the latest expected start (a paused animation) */
const START_WAIT_SLACK_MS = 1000;

const introPending = () => document.documentElement.classList.contains(INTRO_PENDING_CLASS);

/** Runs `fn` once `html.intro-pending` is gone (the intro handed over, or its failsafe fired) */
function afterIntroHandover(fn: () => void): () => void {
  const observer = new MutationObserver(() => {
    if (introPending()) return;
    observer.disconnect();
    fn();
  });
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => observer.disconnect();
}

const startDelay = (animation: Animation) => Number(animation.effect?.getTiming().delay ?? 0);

function hasStarted(animation: Animation): boolean {
  if (animation.playState === "idle" || animation.playState === "finished") return true;
  const time = animation.currentTime;
  return typeof time === "number" && time >= startDelay(animation);
}

/** Web Animations on `el` or one of its ancestors that are still in their delay phase */
function entrancesAwaitingStart(el: Element): Animation[] {
  if (typeof document.getAnimations !== "function") return [];
  return document.getAnimations().filter((animation) => {
    const effect = animation.effect;
    return (
      effect instanceof KeyframeEffect &&
      !effect.pseudoElement &&
      effect.target !== null &&
      effect.target.contains(el) &&
      !hasStarted(animation)
    );
  });
}

/**
 * Calls `fn` on the first frame every animation has left its delay phase.
 * Polls `currentTime` (no layout) so a skip's playbackRate change is followed.
 */
function whenStarted(animations: Animation[], fn: () => void): () => void {
  const remaining = animations.map((animation) => {
    const time = typeof animation.currentTime === "number" ? animation.currentTime : 0;
    return (startDelay(animation) - time) / (Math.abs(animation.playbackRate) || 1);
  });
  const deadline = performance.now() + Math.max(0, ...remaining) + START_WAIT_SLACK_MS;
  let frame = 0;
  const tick = (now: number) => {
    if (now >= deadline || animations.every(hasStarted)) {
      fn();
      return;
    }
    frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(frame);
}

/**
 * A reveal scope for an element whose entrance belongs to the homepage intro
 * (a `data-ripple` target, the hero annotation). Outside the intro it is a
 * plain `useReveal`. While `html.intro-pending` is set it waits for the intro
 * to hand over — HomePage removes the class in the same frame it creates the
 * entrance animations — then adds `.is-in` as soon as every Web Animation on
 * the element or an ancestor has left its delay phase, so decor inside it
 * (a HandArrow) draws with the element's own entrance, sped up by a skip too.
 */
export function useIntroScope<T extends Element>(): RefCallback<T> {
  const cleanupRef = useRef<(() => void) | null>(null);

  return useCallback((el: T | null) => {
    cleanupRef.current?.();
    cleanupRef.current = null;
    if (!el) return;

    if (!introPending()) {
      cleanupRef.current = registerReveal(el, () => ({}));
      return;
    }

    let stop = () => {};
    const cancelHandover = afterIntroHandover(() => {
      const entrances = entrancesAwaitingStart(el);
      stop =
        entrances.length > 0
          ? whenStarted(entrances, () => addStickyClass(el, IN_CLASS))
          : registerReveal(el, () => ({}));
    });
    cleanupRef.current = () => {
      cancelHandover();
      stop();
    };
  }, []);
}
