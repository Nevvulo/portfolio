"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import styled, { keyframes } from "styled-components";
import { StarField } from "@/components/home/StarField";
import { HomeColophon } from "@/components/home/sections/Colophon";
import { Consultancy } from "@/components/home/sections/Consultancy";
import { Explore } from "@/components/home/sections/Explore";
import { Hero, type HeroRefs } from "@/components/home/sections/Hero";
import { Support } from "@/components/home/sections/Support";
import { Work } from "@/components/home/sections/Work";
import type { BentoCardProps } from "@/components/learn";
import { prefersReducedMotion } from "@/components/motion/reveal";
import { SiteNav } from "@/components/navbar/SiteNav";
import { FEATURES } from "@/constants/features";
import { EASE, INTRO } from "@/constants/motion";
import { INTRO_ALWAYS_REPLAY, INTRO_REPLAY_PARAM, INTRO_SESSION_KEY } from "@/lib/theme-boot";
import { type BloomHandle, useVeil, veilStore } from "@/lib/veil-store";
import type { getPostsForBento } from "@/src/db/queries/blog";
import type { featuredContent } from "@/src/db/schema";
import type { Project, Software } from "@/src/db/types";
import { SignedIn, SignedOut } from "@/src/lib/auth";
import type { DiscordWidgetSummary } from "@/types/discord";

/**
 * The signed-in dashboard is its own chunk, so signed-out visitors (who never
 * render it) don't download it. Returning members are flagged before first
 * paint (html[data-auth="in"], see lib/theme-boot.ts), so their fetch starts
 * as this module loads, in parallel with hydration.
 */
const loadAuthenticatedHome = () =>
  import("@/components/home/AuthenticatedHome").then((m) => m.AuthenticatedHome);
const AuthenticatedHome = dynamic(loadAuthenticatedHome, { ssr: false });
if (typeof document !== "undefined" && document.documentElement.dataset.auth === "in") {
  void loadAuthenticatedHome();
}

interface HomeProps {
  discordWidget: DiscordWidgetSummary | null;
  // Static data for unauthenticated homepage (fetched at build/ISR time)
  staticLearnPosts: Awaited<ReturnType<typeof getPostsForBento>> | null;
  staticProjects: Project[] | null;
  staticFeaturedGames: Software[] | null;
  staticFeaturedContent: (typeof featuredContent.$inferSelect)[] | null;
  staticAllSoftware: Software[] | null;
}

/**
 * idle: before the layout effect decides (SSR + hydration)
 * zoom: the full intro — a dot grows into the wordmark's pills as the camera
 *       pulls back (spec §6.3)
 * soft: a repeat visit's compressed version, in place (§6.4)
 * done: at rest (intro finished, reduced motion, or nothing to play)
 */
type IntroPhase = "idle" | "zoom" | "soft" | "done";

/** The "/" row of the per-route veil table (spec §10.2) */
const HOME_VEIL = {
  intensity: 1,
  dimTo: 0.72,
  motion: "live",
  warm: "scroll",
  heroBoost: true,
  cursor: true,
} as const;

// Violent deceleration — nearly all the distance is covered in the first third,
// then a long settle. Drives the camera pull-back.
const INTRO_EASE = EASE.veil;

// Camera timings: it holds on the first pill while that grows out of the dot,
// then pulls back while the rest of the wordmark dominoes in
const INTRO_ZOOM_DURATION_MS = 1300;
const INTRO_ZOOM_DELAY_MS = 500;
/** The plate clears first — nothing shows through it yet but the held-flat
 *  backdrop — while the dot's rose halo lets go (the lava's bloom takes over);
 *  then the dot hands off to the page's first pill beneath it */
const PLATE_CLEAR_MS = 140;
const DOT_HANDOFF_AT_MS = 200;
const HALO_OPACITY = 0.7;

/** Once grown, the pills fade off the real text beneath them (the same colour
 *  where they overlap, so nothing dips) — just long enough to hide the glyphs'
 *  own pixel snapping */
const TEXT_HANDBACK_MS = 120;
/** Each pill's box overhangs its capsule by at least this much, px. Boxes
 *  (their backgrounds, their clips' reference, a composited layer's origin)
 *  are snapped to whole layout pixels — before the camera's scale magnifies
 *  that — so the layer and its boxes sit on whole stage pixels and only the
 *  clip, which is exact, gives a pill its edges. */
const PILL_BLEED_PX = 1;
/** The domino wave: how much a row down counts against the same distance
 *  right, so each letter's pills stack top-down as the wave passes */
const DOMINO_ROW_WEIGHT = 2;
/** < 1: the cadence quickens as the wave travels */
const DOMINO_CADENCE = 0.8;

interface DominoTiming {
  /** The first pill pops out of nothing too (otherwise it is already the dot) */
  firstPops: boolean;
  /** The first pill starts to stretch, and takes this long */
  firstAt: number;
  firstMs: number;
  /** The rest pop as dots from `at`; the last one is fully grown by `doneAt` */
  at: number;
  doneAt: number;
  popMs: number;
  stretchMs: number;
}

/** Full intro: the first pill stretches out of the dot while the camera still
 *  holds, the domino runs through the pull-back (all grown by ~1.5s) */
const FULL_DOMINO: DominoTiming = {
  firstPops: false,
  firstAt: DOT_HANDOFF_AT_MS,
  firstMs: 460,
  at: 420,
  doneAt: 1500,
  popMs: 140,
  stretchMs: 360,
};

/** Repeat visit: the same build, compressed into ~0.7s in place */
const SOFT_DOMINO: DominoTiming = {
  firstPops: true,
  firstAt: 0,
  firstMs: 380,
  at: 110,
  doneAt: 700,
  popMs: 100,
  stretchMs: 260,
};

/** Resting opacity of the hero's train-photo frame */
const HERO_FRAME_OPACITY = 0.06;
/** Point in the pull-back where the train frame starts washing in */
const HERO_FRAME_FADE_AT = 0.5;

/** The idle nav glass fades in this long after the last nav link's ripple */
const NAV_GLASS_LAG_MS = 150;
const NAV_GLASS_MS = 500;
const SPARKLE1_MS = 520;
const SPARKLE2_MS = 560;
const ANNOTATION_MS = 700;
/** Repeat visits: S1 and the note follow the pills (§6.4); without the font
 *  to measure, the wordmark just fades up */
const SOFT_HERO_MARK_MS = 700;
const SOFT_SPARKLE1_AT_MS = 700;
const SOFT_ANNOTATION_AT_MS = 800;
const SOFT_RIPPLE_OFFSET_PX = 10;
/** Hovering the wordmark replays its glint at most this often */
const GLINT_REPLAY_GAP_MS = 4000;

const INTRO_PENDING_CLASS = "intro-pending";
const INTRO_SOFT_CLASS = "intro-soft";

type IntroWindow = Window & { __nevIntro?: boolean };
type Point = { x: number; y: number };

interface RippleTiming {
  start: number;
  perPx: number;
  maxExtra: number;
  duration: number;
  offset: number;
}

const FULL_RIPPLE: RippleTiming = {
  start: INTRO.RIPPLE_START_MS,
  perPx: INTRO.RIPPLE_MS_PER_PX,
  maxExtra: INTRO.RIPPLE_MAX_EXTRA_MS,
  duration: INTRO.RIPPLE_DURATION_MS,
  offset: INTRO.RIPPLE_OFFSET_PX,
};

const SOFT_RIPPLE: RippleTiming = {
  start: INTRO.SOFT_RIPPLE_START_MS,
  perPx: INTRO.SOFT_RIPPLE_MS_PER_PX,
  maxExtra: INTRO.SOFT_RIPPLE_MAX_EXTRA_MS,
  duration: INTRO.SOFT_RIPPLE_DURATION_MS,
  offset: SOFT_RIPPLE_OFFSET_PX,
};

/** Set once HomePage has mounted in this document (tells a client-side
 *  navigation home apart from the first load) */
let homeMountedBefore = false;

/** Hand the page over: drop the boot script's intro visibility classes */
function releaseIntroClasses() {
  document.documentElement.classList.remove(INTRO_PENDING_CLASS, INTRO_SOFT_CLASS);
}

/** The once-per-session gate, as the head boot script applies it */
function introSeen(): boolean {
  if (INTRO_ALWAYS_REPLAY) return false;
  try {
    return (
      sessionStorage.getItem(INTRO_SESSION_KEY) === "1" &&
      !INTRO_REPLAY_PARAM.test(window.location.search)
    );
  } catch {
    return false; // private browsing
  }
}

/** This document was first loaded on "/" (not navigated to client-side) */
function documentBootedHome(): boolean {
  try {
    const [entry] = performance.getEntriesByType("navigation");
    return entry ? new URL(entry.name).pathname === "/" : false;
  } catch {
    return false;
  }
}

const centreOf = (rect: DOMRect): Point => ({
  x: rect.left + rect.width / 2,
  y: rect.top + rect.height / 2,
});

/** Bloom origin when there is nothing to grow out of */
const viewportCentre = (): Point => ({ x: window.innerWidth / 2, y: window.innerHeight / 2 });

const lerp = (from: number, to: number, t: number) => from + (to - from) * t;

//** One capsule of the rendered wordmark: px from TitleBase's box, unscaled */
interface Pill {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Where a pill starts: the dot at its left end (its left cap's centre). Every
 *  pill grows rightward out of this point, like a pen stroke. */
const pillAnchor = (pill: Pill): Point => ({
  x: pill.x + Math.min(pill.w, pill.h) / 2,
  y: pill.y + pill.h / 2,
});

/**
 * Measures every pill of the rendered Sixtyfour wordmark: each glyph is drawn
 * on a canvas at its real pen position (letter-spacing included) and baseline,
 * at the real font size × devicePixelRatio, then scanned — rows of ink make
 * bands, and runs of ink within a band are pills (a run that touches across
 * two letters is one pill, as it reads). Edges come from the anti-aliased
 * coverage through each pill's middle, so a rect matches the real text to a
 * fraction of a pixel. Read-only: call it before anything is transformed.
 */
function measureWordmarkPills(base: HTMLElement): Pill[] | null {
  try {
    const node = base.firstChild;
    const text = base.textContent ?? "";
    if (!(node instanceof Text) || !text) return null;
    const cs = getComputedStyle(base);
    const fontSize = Number.parseFloat(cs.fontSize);
    if (!fontSize) return null;
    const box = base.getBoundingClientRect();
    if (box.width === 0) return null;

    // The baseline, from a zero-size inline-block (its top edge sits on it)
    const probe = document.createElement("span");
    probe.style.cssText = "display:inline-block;width:0;height:0";
    base.appendChild(probe);
    const baseline = probe.getBoundingClientRect().top - box.top;
    probe.remove();
    // Each glyph's pen position as laid out
    const range = document.createRange();
    const pens: number[] = [];
    for (let i = 0; i < text.length; i++) {
      range.setStart(node, i);
      range.setEnd(node, i + 1);
      pens.push(range.getBoundingClientRect().left - box.left);
    }

    // At least 2× so even the narrow gaps between rows on a phone stay clear
    const k = Math.min(Math.max(window.devicePixelRatio || 1, 2), 3);
    const PAD = 4;
    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(box.width * k) + PAD * 2;
    canvas.height = Math.ceil(box.height * k) + PAD * 2;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return null;
    ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${fontSize * k}px ${cs.fontFamily}`;
    ctx.fillStyle = "#fff";
    for (let i = 0; i < text.length; i++) {
      ctx.fillText(text.charAt(i), PAD + (pens[i] ?? 0) * k, PAD + baseline * k);
    }

    const W = canvas.width;
    const H = canvas.height;
    const data = ctx.getImageData(0, 0, W, H).data;
    const alpha = (x: number, y: number) => data[(y * W + x) * 4 + 3] ?? 0;
    const INK = 16; // alpha that counts as ink when finding bands and runs

    const bands: Array<[number, number]> = [];
    let bandStart = -1;
    for (let y = 0; y <= H; y++) {
      let ink = false;
      if (y < H) {
        for (let x = 0; x < W; x++) {
          if (alpha(x, y) > INK) {
            ink = true;
            break;
          }
        }
      }
      if (ink && bandStart === -1) bandStart = y;
      if (!ink && bandStart !== -1) {
        bands.push([bandStart, y]);
        bandStart = -1;
      }
    }

    const pills: Pill[] = [];
    for (const [y0, y1] of bands) {
      const mid = (y0 + y1 - 1) >> 1;
      let runStart = -1;
      for (let x = 0; x <= W; x++) {
        let ink = false;
        if (x < W) {
          for (let y = y0; y < y1; y++) {
            if (alpha(x, y) > INK) {
              ink = true;
              break;
            }
          }
        }
        if (ink && runStart === -1) runStart = x;
        if (ink || runStart === -1) continue;
        // Width and centre from the coverage along the band's middle row…
        let width = 0;
        let sumX = 0;
        for (let xx = runStart; xx < x; xx++) {
          const a = alpha(xx, mid) / 255;
          width += a;
          sumX += a * (xx + 0.5);
        }
        runStart = -1;
        if (width < 1) continue;
        const cx = sumX / width;
        // …height and centre from the coverage down the run's middle column
        const col = Math.floor(cx);
        let height = 0;
        let sumY = 0;
        for (let yy = y0; yy < y1; yy++) {
          const a = alpha(col, yy) / 255;
          height += a;
          sumY += a * (yy + 0.5);
        }
        if (height < 1) continue;
        const cy = sumY / height;
        pills.push({
          x: (cx - width / 2 - PAD) / k,
          y: (cy - height / 2 - PAD) / k,
          w: width / k,
          h: height / k,
        });
      }
    }

    // Sanity: Sixtyfour's pills are all one height; anything else means the
    // font wasn't the one drawn (fallback face, blocked canvas readback)
    if (pills.length < text.length) return null;
    const heights = pills.map((pill) => pill.h).sort((a, b) => a - b);
    const median = heights[heights.length >> 1] ?? 0;
    if (!(median > 0) || pills.some((pill) => Math.abs(pill.h - median) > median * 0.25)) {
      return null;
    }
    return pills;
  } catch {
    return null;
  }
}

/** The top-left pill of the "n": the one the intro's dot becomes */
function firstPillIndex(pills: Pill[]): number {
  const left = Math.min(...pills.map((pill) => pill.x));
  let first = -1;
  pills.forEach((pill, i) => {
    if (pill.x - left > pill.h / 2) return; // not in the leftmost column
    if (first === -1 || pill.y < (pills[first]?.y ?? Number.POSITIVE_INFINITY)) first = i;
  });
  return Math.max(first, 0);
}

const px = (v: number) => `${v.toFixed(3)}px`;

/** A pill's mounted box, and its clip at each stage of its growth */
interface MountedPill {
  el: HTMLElement;
  clip: Record<"point" | "dot" | "pill", string>;
}

/**
 * Fills the pill layer: per pill, a box on whole pixels (of the stage) around
 * its glyph's ink plus the bleed, filled with the wordmark's gradient framed
 * exactly as it is on the text. Each pill's clip, inside its box: a point at
 * its left cap's centre, a dot as tall as the pill, then the whole capsule —
 * always a capsule, growing rightward from its left edge, round caps intact.
 */
function mountPills(
  layer: HTMLElement,
  base: HTMLElement,
  stage: HTMLElement,
  pills: Pill[],
): MountedPill[] {
  const box = base.getBoundingClientRect();
  const frame = stage.getBoundingClientRect();
  // Nudge the layer itself onto whole stage pixels too: it becomes a layer of
  // its own as it fades off the text, and must not shift as it does
  const at = layer.getBoundingClientRect();
  const lx = at.left - frame.left;
  const ly = at.top - frame.top;
  layer.style.left = px(Math.round(lx) - lx);
  layer.style.top = px(Math.round(ly) - ly);
  const origin = { left: frame.left + Math.round(lx), top: frame.top + Math.round(ly) };
  const b = PILL_BLEED_PX;
  const mounted = pills.map((pill) => {
    // The ink, and its box snapped outward to whole pixels, in stage px
    const top = box.top - frame.top + pill.y;
    const left = box.left - frame.left + pill.x;
    const boxTop = Math.floor(top - b);
    const boxLeft = Math.floor(left - b);
    const boxBottom = Math.ceil(top + pill.h + b);
    const boxRight = Math.ceil(left + pill.w + b);
    const el = document.createElement("span");
    el.style.cssText =
      `left:${px(boxLeft + frame.left - origin.left)};top:${px(boxTop + frame.top - origin.top)};` +
      `width:${boxRight - boxLeft}px;height:${boxBottom - boxTop}px;` +
      `background-size:${px(box.width)} ${px(box.height)};` +
      `background-position:${px(left - pill.x - boxLeft)} ${px(top - pill.y - boxTop)}`;
    // Insets of the capsule within the box
    const t = top - boxTop;
    const l = left - boxLeft;
    const bt = boxBottom - (top + pill.h);
    const r = boxRight - (left + pill.w);
    // Left-anchored: the point and the dot sit on the pill's left cap, and the
    // capsule stretches rightward out of them (its left edge never moves)
    const cap = Math.min(pill.w, pill.h);
    const rest = pill.w - cap;
    const radius = px(pill.h / 2);
    return {
      el,
      clip: {
        point: `inset(${px(t + pill.h / 2)} ${px(r + rest + cap / 2)} ${px(bt + pill.h / 2)} ${px(l + cap / 2)} round 0px)`,
        dot: `inset(${px(t)} ${px(r + rest)} ${px(bt)} ${px(l)} round ${radius})`,
        pill: `inset(${px(t)} ${px(r)} ${px(bt)} ${px(l)} round ${radius})`,
      },
    };
  });
  layer.replaceChildren(...mounted.map((pill) => pill.el));
  return mounted;
}

/**
 * The domino: the first pill stretches out of its dot, then every other pill
 * pops as a dot and stretches into place, in a diagonal wave from the first
 * one (rightward across the letters, down each one) whose cadence quickens.
 * Every clip holds its start through its delay. Returns the pill animations.
 */
function growPills(
  mounted: MountedPill[],
  pills: Pill[],
  firstIndex: number,
  timing: DominoTiming,
): Animation[] {
  const first = pills[firstIndex];
  if (!first) return [];
  const origin = pillAnchor(first);
  const keys = pills.map((pill) => {
    const c = pillAnchor(pill);
    return Math.max(0, c.x - origin.x + DOMINO_ROW_WEIGHT * (c.y - origin.y));
  });
  const maxKey = Math.max(...keys) || 1;
  const span = timing.doneAt - timing.popMs - timing.stretchMs - timing.at;

  return mounted.map(({ el, clip }, i) => {
    const isFirst = i === firstIndex;
    const pops = !isFirst || timing.firstPops;
    const stretchMs = isFirst ? timing.firstMs : timing.stretchMs;
    const popMs = pops ? (isFirst ? Math.min(timing.popMs, stretchMs / 3) : timing.popMs) : 0;
    const duration = popMs + stretchMs;
    const delay = isFirst
      ? timing.firstAt
      : timing.at + span * ((keys[i] ?? 0) / maxKey) ** DOMINO_CADENCE;
    const frames: Keyframe[] = [];
    if (pops) frames.push({ clipPath: clip.point, easing: EASE.silk });
    frames.push(
      { clipPath: clip.dot, offset: popMs / duration, easing: EASE.glide },
      { clipPath: clip.pill },
    );
    return el.animate(frames, { duration, delay, fill: "both" });
  });
}

/** Holds the real wordmark text hidden while its pills stand in for it. Its
 *  visibility, not opacity: an opacity animation would composite the text
 *  into a layer of its own, whose snapped origin shifts it under the camera */
function holdHidden(el: HTMLElement): Animation {
  return el.animate([{ visibility: "hidden" }, { visibility: "hidden" }], {
    duration: 1,
    fill: "forwards",
  });
}

/** Shows the real text beneath the grown pills, fades them off it, drops them */
function handBackText(layer: HTMLElement, hold: Animation): Animation {
  hold.cancel();
  const fade = layer.animate([{ opacity: 1 }, { opacity: 0 }], { duration: TEXT_HANDBACK_MS });
  const drop = () => {
    layer.replaceChildren();
    layer.removeAttribute("style");
  };
  fade.finished.then(drop, drop);
  return fade;
}

/**
 * Measures the left side bearing of the rendered wordmark's first glyph (px
 * from the layout box's left edge to the first ink) so content beneath can
 * align exactly with the first bar of "nevulo".
 */
function measureTitleInkLeft(title: HTMLElement, text: string): number | null {
  try {
    const cs = getComputedStyle(title);
    const fontSize = Number.parseFloat(cs.fontSize);
    if (!fontSize) return null;
    const SAMPLE = 160;
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return null;
    const font = `${cs.fontWeight} ${SAMPLE}px ${cs.fontFamily}`;
    ctx.font = font;
    canvas.width = Math.ceil(SAMPLE * 1.2); // first glyph is enough
    canvas.height = Math.ceil(SAMPLE * 1.5);
    ctx.font = font;
    ctx.textBaseline = "top";
    ctx.fillStyle = "#fff";
    ctx.fillText(text, 0, 0);
    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
    for (let x = 0; x < canvas.width; x++) {
      for (let y = 0; y < canvas.height; y += 2) {
        if ((data[(y * canvas.width + x) * 4 + 3] ?? 0) > 40) {
          return (x / SAMPLE) * fontSize;
        }
      }
    }
    return null;
  } catch {
    return null;
  }
}

interface RippleTarget {
  el: HTMLElement;
  rect: DOMRect;
}

/** Every [data-ripple] element (hero, SiteNav, explore peek), measured as is */
function measureRippleTargets(): RippleTarget[] {
  return Array.from(document.querySelectorAll<HTMLElement>("[data-ripple]")).map((el) => ({
    el,
    rect: el.getBoundingClientRect(),
  }));
}

/**
 * The nearest-edge spatial ripple (spec §6.2): each target fades in from a
 * touch toward `c` (the wordmark's first pill), delayed by its distance from
 * it. Returns each
 * target's delay. Every animation holds its hidden state with
 * `fill: "backwards"`, so the visibility classes can go the same frame.
 */
function rippleOut(
  targets: RippleTarget[],
  c: Point,
  timing: RippleTiming,
  into: Animation[],
): Map<HTMLElement, number> {
  const delays = new Map<HTMLElement, number>();
  for (const { el, rect: r } of targets) {
    const dx = Math.max(r.left - c.x, 0, c.x - r.right);
    const dy = Math.max(r.top - c.y, 0, c.y - r.bottom);
    const d = Math.hypot(dx, dy); // nearest EDGE
    const vx = r.left + r.width / 2 - c.x;
    const vy = r.top + r.height / 2 - c.y;
    const len = Math.hypot(vx, vy) || 1;
    const ux = vx / len;
    const uy = vy / len;
    const delay = timing.start + Math.min(timing.perPx * d, timing.maxExtra);
    const blur = el.dataset.ripple === "blur";
    const from: Keyframe = {
      opacity: 0,
      translate: `${(-ux * timing.offset).toFixed(2)}px ${(-uy * timing.offset).toFixed(2)}px`,
      scale: "0.98",
    };
    const to: Keyframe = { opacity: 1, translate: "0px 0px", scale: "1" };
    if (blur) {
      from.filter = "blur(8px)";
      to.filter = "blur(0px)";
    }
    into.push(
      el.animate([from, to], {
        duration: timing.duration,
        delay,
        easing: EASE.silk,
        fill: "backwards",
      }),
    );
    delays.set(el, delay);
  }
  return delays;
}

/**
 * The idle nav glass fades in just after the last of the nav links it sits
 * behind has rippled in: max(nav delays) + 150 (§6.3). Login, far out in the
 * corner, is a later tail of its own and doesn't hold the pill back.
 */
function fadeInNavGlass(
  targets: RippleTarget[],
  delays: Map<HTMLElement, number>,
  into: Animation[],
) {
  const glass = document.querySelector<HTMLElement>("[data-nav-glass]");
  const links = glass?.parentElement;
  if (!glass || !links) return;
  let last = 0;
  for (const { el, rect } of targets) {
    if (rect.width > 0 && links.contains(el)) last = Math.max(last, delays.get(el) ?? 0);
  }
  into.push(
    glass.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: NAV_GLASS_MS,
      delay: last + NAV_GLASS_LAG_MS,
      easing: EASE.silk,
      fill: "backwards",
    }),
  );
}

/**
 * The skull pops up beside the wordmark: one composed move on its inner fill
 * (never the measured box). It rises out of its jaw pivot with a small tilt and
 * a single soft overshoot, while a short fade covers only the first frames, so
 * it never dips or double-animates. Both hold their start through the delay.
 */
function popSkull(box: HTMLElement | null, delay: number, into: Animation[]) {
  const fill = box?.querySelector<HTMLElement>("[data-skull-fill]");
  if (!fill) return;
  into.push(
    fill.animate(
      [
        { transform: "translate3d(0, 18%, 0) scale(0.62) rotate(-9deg)" },
        { transform: "translate3d(0, 0, 0) scale(1) rotate(0deg)" },
      ],
      { duration: INTRO.SKULL_POP_MS, delay, easing: EASE.springDock, fill: "backwards" },
    ),
    fill.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: INTRO.SKULL_FADE_MS,
      delay,
      easing: "ease-out",
      fill: "backwards",
    }),
  );
}

/** Pops sparkle S1 in: scale 0 → 1, rotate −30° → 0 (petal) */
function popSparkle(el: HTMLElement | null, delay: number, into: Animation[]) {
  if (!el) return;
  into.push(
    el.animate([{ transform: "scale(0) rotate(-30deg)" }, { transform: "scale(1) rotate(0deg)" }], {
      duration: SPARKLE1_MS,
      delay,
      easing: EASE.petal,
      fill: "backwards",
    }),
  );
}

/** The hero note settles in: FadeUp sm with its tilt going −10° → −6° (petal) */
function settleAnnotation(el: HTMLElement | null, delay: number, into: Animation[]) {
  if (!el) return;
  into.push(
    el.animate(
      [
        { opacity: 0, translate: "0 10px", rotate: "-4deg", filter: "blur(4px)" },
        { opacity: 1, translate: "0 0", rotate: "0deg", filter: "blur(0px)" },
      ],
      { duration: ANNOTATION_MS, delay, easing: EASE.petal, fill: "backwards" },
    ),
  );
}

/** Wordmark glint keyframes: a white band sweeps across the glyphs (§6.3) */
const GLINT_FRAMES: Keyframe[] = [
  { backgroundPosition: "120% 0", opacity: 0 },
  { opacity: 1, offset: 0.3 },
  { opacity: 1, offset: 0.7 },
  { backgroundPosition: "-20% 0", opacity: 0 },
];

/** The glint lives on a ::after (no duplicate text in the heading) */
const canAnimatePseudo = () =>
  typeof KeyframeEffect !== "undefined" && "pseudoElement" in KeyframeEffect.prototype;

function playGlint(host: HTMLElement | null, delay: number): Animation | null {
  if (!host || !canAnimatePseudo()) return null;
  return host.animate(GLINT_FRAMES, {
    duration: INTRO.GLINT_MS,
    delay,
    easing: EASE.sway,
    pseudoElement: "::after",
  });
}

/** Describe the lava for the signed-out homepage; restored on unmount */
function HomeVeil() {
  useVeil(HOME_VEIL);
  return null;
}

export default function Home({
  discordWidget,
  staticLearnPosts,
  staticProjects,
  staticFeaturedGames,
  staticFeaturedContent,
  staticAllSoftware,
}: HomeProps) {
  // Intro: a dot grows into the wordmark's first pill, the rest domino in
  // around it, and the whole page pulls back into place
  const [introPhase, setIntroPhase] = useState<IntroPhase>("idle");
  const zoomStageRef = useRef<HTMLDivElement>(null);
  const introVeilRef = useRef<HTMLDivElement>(null);
  const introHaloRef = useRef<HTMLDivElement>(null);
  const introDotRef = useRef<HTMLDivElement>(null);
  const heroFrameRef = useRef<HTMLDivElement>(null);
  const heroLogoRef = useRef<HTMLDivElement>(null);
  const heroTitleRef = useRef<HTMLHeadingElement>(null);
  const titleBaseRef = useRef<HTMLSpanElement>(null);
  const pillLayerRef = useRef<HTMLSpanElement>(null);
  const titleInkRef = useRef<HTMLSpanElement>(null);
  const taglineRef = useRef<HTMLDivElement>(null);
  const sparkleOneRef = useRef<HTMLSpanElement>(null);
  const sparkleTwoRef = useRef<HTMLSpanElement>(null);
  const heroAnnotationRef = useRef<HTMLDivElement>(null);
  // Left inset of the wordmark's first bar — aligns the sub-row with it
  const [subIndent, setSubIndent] = useState<number | null>(null);
  // When the hero skull scrolls out of view, a small skull docks into the navbar
  const [heroSkullVisible, setHeroSkullVisible] = useState(true);
  // The tagline starts with its own ripple (or after the default pause at rest)
  const [role, setRole] = useState<{ start: boolean; delayMs?: number }>({ start: false });

  // Post-intro animations (ripple, glint, nod, sparkles, note) outlive the
  // intro phase and are only cancelled on unmount; so is the veil bloom
  const postIntroRef = useRef<Animation[]>([]);
  const bloomRef = useRef<BloomHandle | null>(null);
  const decidedRef = useRef(false);
  const releaseTimerRef = useRef<number | undefined>(undefined);
  const lastGlintRef = useRef(Number.NEGATIVE_INFINITY);

  const heroRefs: HeroRefs = {
    logo: heroLogoRef,
    title: heroTitleRef,
    titleBase: titleBaseRef,
    pills: pillLayerRef,
    titleInk: titleInkRef,
    tagline: taglineRef,
    sparkleOne: sparkleOneRef,
    sparkleTwo: sparkleTwoRef,
    annotation: heroAnnotationRef,
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const title = heroTitleRef.current;
      if (!title) return;
      const fontSize = getComputedStyle(title).fontSize;
      try {
        await Promise.race([
          document.fonts.load(`400 ${fontSize} "Sixtyfour"`),
          new Promise((resolve) => setTimeout(resolve, 2000)),
        ]);
      } catch {
        /* use whatever is rendered */
      }
      if (cancelled) return;
      const indent = measureTitleInkLeft(title, "nevulo");
      if (indent !== null) setSubIndent(indent);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Decide before first paint which intro runs. The head boot script has
  // already marked an eligible visit with html.intro-pending (+ intro-soft
  // when this session has seen the full intro).
  useLayoutEffect(() => {
    if (decidedRef.current) return;
    decidedRef.current = true;
    const firstMount = !homeMountedBefore;
    homeMountedBefore = true;
    const html = document.documentElement;

    // Signed-in visits (boot script hint) skip the intro: it plays on the
    // public homepage, which they're about to swap out
    if (prefersReducedMotion() || html.dataset.auth === "in") {
      releaseIntroClasses();
      setRole({ start: true });
      setIntroPhase("done");
      return;
    }

    let soft = html.classList.contains(INTRO_SOFT_CLASS);
    if (!html.classList.contains(INTRO_PENDING_CLASS)) {
      if (firstMount && documentBootedHome()) {
        // The boot script's failsafe already gave up (a very slow first
        // load): the page has been showing at rest, so leave it be — and let
        // go of the veil if it was still holding flat for an intro
        bloomRef.current = veilStore.bloom({ origin: viewportCentre, durationMs: 0 });
        setRole({ start: true });
        setIntroPhase("done");
        return;
      }
      // A client-side navigation home: mark the visit like the boot script
      // would, before this first paint, so nothing flashes
      soft = introSeen();
      html.classList.add(INTRO_PENDING_CLASS);
      if (soft) html.classList.add(INTRO_SOFT_CLASS);
    }

    (window as IntroWindow).__nevIntro = true;
    try {
      sessionStorage.setItem(INTRO_SESSION_KEY, "1");
    } catch {
      /* private browsing */
    }
    setIntroPhase(soft ? "soft" : "zoom");
  }, []);

  // Unmount only: stop the post-intro animations and the bloom, and hand the
  // visibility classes back. The release is deferred a tick so StrictMode's
  // simulated remount (which re-runs this effect) can cancel it.
  useEffect(() => {
    window.clearTimeout(releaseTimerRef.current);
    return () => {
      for (const animation of postIntroRef.current) animation.cancel();
      postIntroRef.current = [];
      const bloomed = bloomRef.current !== null;
      bloomRef.current?.cancel();
      bloomRef.current = null;
      releaseTimerRef.current = window.setTimeout(() => {
        // Left before the intro reached its bloom (e.g. still on the font
        // gate): let go of the veil now rather than leave it held flat until
        // its own failsafe
        if (!bloomed && document.documentElement.classList.contains(INTRO_PENDING_CLASS)) {
          veilStore.bloom({ origin: viewportCentre, durationMs: 0 });
        }
        releaseIntroClasses();
      }, 0);
    };
  }, []);

  // Repeat visit (§6.4): no veil, no camera — the pills domino in place,
  // compressed. t = 0 is this layout effect.
  useLayoutEffect(() => {
    if (introPhase !== "soft") return;
    const stage = zoomStageRef.current;
    const title = heroTitleRef.current;
    const base = titleBaseRef.current;
    const layer = pillLayerRef.current;
    if (!title || !base || !layer) {
      // Nothing to build: settle at rest, veil included
      bloomRef.current = veilStore.bloom({ origin: viewportCentre, durationMs: 0 });
      releaseIntroClasses();
      setRole({ start: true });
      return;
    }

    // Measure before anything moves. The pills need the real font, which a
    // repeat visit nearly always has; without it the wordmark just fades up.
    const fontSize = getComputedStyle(title).fontSize;
    const pills = document.fonts.check(`400 ${fontSize} "Sixtyfour"`)
      ? measureWordmarkPills(base)
      : null;
    const firstIndex = pills ? firstPillIndex(pills) : 0;
    const first = pills?.[firstIndex];
    const box = base.getBoundingClientRect();
    // Everything ripples out of the first pill (or the wordmark's start)
    const c = first
      ? { x: box.left + pillAnchor(first).x, y: box.top + pillAnchor(first).y }
      : { x: box.left, y: box.top + box.height / 2 };
    const targets = measureRippleTargets();
    const post: Animation[] = [];

    bloomRef.current = veilStore.bloom({
      origin: () => c,
      durationMs: INTRO.SOFT_BLOOM_DURATION_MS,
    });

    if (pills && stage) {
      const mounted = mountPills(layer, base, stage, pills);
      const hold = holdHidden(base);
      const grow = growPills(mounted, pills, firstIndex, SOFT_DOMINO);
      post.push(hold, ...grow);
      // The real text takes over once the last pill is grown
      Promise.all(grow.map((animation) => animation.finished)).then(
        () => postIntroRef.current.push(handBackText(layer, hold)),
        () => {
          /* cancelled on unmount */
        },
      );
    } else {
      post.push(
        base.animate(
          [
            { opacity: 0, filter: "blur(6px)" },
            { opacity: 1, filter: "blur(0px)" },
          ],
          { duration: SOFT_HERO_MARK_MS, easing: EASE.silk, fill: "backwards" },
        ),
      );
    }
    const delays = rippleOut(targets, c, SOFT_RIPPLE, post);
    fadeInNavGlass(targets, delays, post);
    popSkull(heroLogoRef.current, INTRO.SOFT_SKULL_POP_AT_MS, post);
    popSparkle(sparkleOneRef.current, SOFT_SPARKLE1_AT_MS, post);
    settleAnnotation(heroAnnotationRef.current, SOFT_ANNOTATION_AT_MS, post);
    postIntroRef.current.push(...post);

    // Same frame as the animations above: hand the page over
    releaseIntroClasses();
    const taglineDelay = taglineRef.current ? delays.get(taglineRef.current) : undefined;
    setRole({ start: true, delayMs: taglineDelay });
  }, [introPhase]);

  // Drive the full intro with WAAPI. The whole page is one "camera": it starts
  // zoomed in on the wordmark's first pill — at the scale where that pill is
  // exactly as tall as the veil's dot, centred on it — so the dot hands off to
  // the page in one invisible frame. The pill stretches out of the dot, the
  // camera pulls back to identity, and the rest of the wordmark dominoes in.
  useEffect(() => {
    if (introPhase !== "zoom") return;
    const stage = zoomStageRef.current;
    const veil = introVeilRef.current;
    const dot = introDotRef.current;
    const target = heroLogoRef.current;
    const title = heroTitleRef.current;
    const base = titleBaseRef.current;
    const layer = pillLayerRef.current;

    // Nothing to choreograph: settle at rest straight away (the veil blooms
    // at once rather than waiting out its own failsafe)
    const skipToRest = () => {
      bloomRef.current = veilStore.bloom({ origin: viewportCentre, durationMs: 0 });
      releaseIntroClasses();
      setRole({ start: true });
      setIntroPhase("done");
    };

    if (!stage || !veil || !dot || !target || !title || !base || !layer) {
      skipToRest();
      return;
    }

    // Block scrolling for the intro WITHOUT overflow:hidden — hiding the
    // scrollbar mid-intro shifts the layout (CLS); the scrollbar stays put
    const preventScroll = (e: Event) => e.preventDefault();
    const preventScrollKeys = (e: KeyboardEvent) => {
      if ([" ", "PageDown", "PageUp", "ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) {
        e.preventDefault();
      }
    };
    window.addEventListener("wheel", preventScroll, { passive: false });
    window.addEventListener("touchmove", preventScroll, { passive: false });
    window.addEventListener("keydown", preventScrollKeys);
    const unlockScroll = () => {
      window.removeEventListener("wheel", preventScroll);
      window.removeEventListener("touchmove", preventScroll);
      window.removeEventListener("keydown", preventScrollKeys);
    };

    let cancelled = false;
    // Intro-only animations: done with once the camera lands
    const animations: Animation[] = [];
    let removeSkipListeners = () => {};
    // Swaps the grown pills for the real text (once); nothing to do until
    // they are mounted
    let handBack = () => {};

    const run = async () => {
      // The pill geometry comes from the real font — wait for it (the veil
      // and its dot cover this), but never block the intro on a slow font
      const fontSize = getComputedStyle(title).fontSize;
      try {
        await Promise.race([
          document.fonts.load(`400 ${fontSize} "Sixtyfour"`),
          new Promise((resolve) => setTimeout(resolve, 1500)),
        ]);
      } catch {
        /* fall back to whatever is rendered */
      }
      // The dot is the start frame: let it finish breathing in first
      await Promise.all(
        dot.getAnimations({ subtree: true }).map((animation) => animation.finished),
      ).catch(() => {});
      if (cancelled) return;

      // Measure everything before any transform is applied
      const titleRect = title.getBoundingClientRect();
      // A page that isn't at the top (a reload or Back restoring the scroll
      // position) settles at rest where it is: the camera frames the hero
      const offScreen = titleRect.bottom < 0 || titleRect.top > window.innerHeight;
      if (titleRect.width === 0 || window.scrollY > 0 || offScreen) {
        unlockScroll();
        skipToRest();
        return;
      }
      const pills = measureWordmarkPills(base);
      if (!pills) {
        // No pills to build (the font never arrived): play the in-place
        // repeat-visit version instead, which fades the wordmark up
        unlockScroll();
        setIntroPhase("soft");
        return;
      }
      const firstIndex = firstPillIndex(pills);
      const first = pills[firstIndex] as Pill;
      const box = base.getBoundingClientRect();
      const stageRect = stage.getBoundingClientRect();
      const dotRect = dot.getBoundingClientRect();
      // The first pill's final centre, and the dot's (the camera's start)
      const c = { x: box.left + pillAnchor(first).x, y: box.top + pillAnchor(first).y };
      const d = centreOf(dotRect);
      const rippleTargets = measureRippleTargets();
      const mounted = mountPills(layer, base, stage, pills);
      const runStart = performance.now();

      // Zoom so the first pill's dot IS the veil's dot: as big, centred on it
      const scale = Math.max(1, dotRect.height / first.h);
      const tx = d.x - stageRect.left - scale * (c.x - stageRect.left);
      const ty = d.y - stageRect.top - scale * (c.y - stageRect.top);
      // …and frame the dot's gradient as the first pill's slice of the
      // wordmark's (CSS approximates this from the font's metrics)
      dot.style.setProperty("--intro-dot-grad-size", `100% ${(box.height * scale).toFixed(2)}px`);
      dot.style.setProperty("--intro-dot-grad-position", `0 ${(-first.y * scale).toFixed(2)}px`);

      const stageAnimation = stage.animate(
        [
          { transform: `translate3d(${tx}px, ${ty}px, 0) scale(${scale})` },
          { transform: "translate3d(0px, 0px, 0) scale(1)" },
        ],
        {
          duration: INTRO_ZOOM_DURATION_MS,
          delay: INTRO_ZOOM_DELAY_MS,
          easing: INTRO_EASE,
          fill: "both",
        },
      );
      animations.push(stageAnimation);

      // The plate clears straight away: under it the camera already frames
      // the first pill as a dot, everything else is held hidden and the
      // backdrop is held flat, so nothing changes. The halo lets go meanwhile
      // (it rides above the page, so it must be gone before the handoff).
      // The veil's dot stays above both at full opacity and is then cut in
      // one frame: the page pill behind it is the same colour, size and
      // place, so the swap is invisible.
      animations.push(
        veil.animate([{ opacity: 1 }, { opacity: 0 }], {
          duration: PLATE_CLEAR_MS,
          easing: "linear",
          fill: "both",
        }),
        dot.animate([{ opacity: 1 }, { opacity: 0 }], {
          duration: 1,
          delay: DOT_HANDOFF_AT_MS,
          fill: "both",
        }),
      );
      const halo = introHaloRef.current;
      if (halo) {
        animations.push(
          halo.animate([{ opacity: 1 }, { opacity: 0 }], {
            duration: DOT_HANDOFF_AT_MS,
            easing: "ease-out",
            fill: "both",
          }),
        );
      }

      // The train frame washes in from nothing halfway through the pull-back,
      // so the hero arrives on an empty backdrop and gains its texture as the
      // camera settles. `fill: backwards` (not `both`) holds it hidden through
      // the delay but hands opacity back to CSS on finish, leaving the
      // scroll-away fade tied to $visible intact.
      const heroFrame = heroFrameRef.current;
      if (heroFrame) {
        animations.push(
          heroFrame.animate([{ opacity: 0 }, { opacity: HERO_FRAME_OPACITY }], {
            duration: INTRO_ZOOM_DURATION_MS * (1 - HERO_FRAME_FADE_AT) * 0.85,
            delay: INTRO_ZOOM_DELAY_MS + INTRO_ZOOM_DURATION_MS * HERO_FRAME_FADE_AT,
            easing: "ease-out",
            fill: "backwards",
          }),
        );
      }

      // The wordmark: the real text is held hidden while its pills grow — the
      // first out of the dot, the rest in the domino — and takes over again
      // once the last one is grown
      const hold = holdHidden(base);
      const grow = growPills(mounted, pills, firstIndex, FULL_DOMINO);
      animations.push(hold, ...grow);
      handBack = () => {
        handBack = () => {};
        animations.push(handBackText(layer, hold));
      };
      Promise.all(grow.map((animation) => animation.finished)).then(
        () => handBack(),
        () => {
          /* cancelled: the cleanup hands back */
        },
      );

      // ---- Post-intro: everything that settles after the wordmark --------
      // Created in this one synchronous block, together with the class
      // removal below (StaticAnnotation's arrow reads them right after).
      const post: Animation[] = [];
      const delays = rippleOut(rippleTargets, c, FULL_RIPPLE, post);
      fadeInNavGlass(rippleTargets, delays, post);

      // Wordmark glint, once every pill has landed
      const glint = playGlint(titleInkRef.current, INTRO.GLINT_AT_MS);
      if (glint) post.push(glint);
      lastGlintRef.current = runStart + INTRO.GLINT_AT_MS;

      // The skull pops up as the last pills land
      popSkull(target, INTRO.SKULL_POP_AT_MS, post);

      popSparkle(sparkleOneRef.current, INTRO.SPARKLE1_AT_MS, post);

      // S2: a one-shot honey glint at the skull's bottom-left (rests hidden)
      const sparkleTwo = sparkleTwoRef.current;
      if (sparkleTwo) {
        post.push(
          sparkleTwo.animate(
            [
              { opacity: 1, transform: "scale(0) rotate(0deg)", easing: EASE.petal },
              { opacity: 1, transform: "scale(1) rotate(22deg)", offset: 0.45, easing: EASE.silk },
              { opacity: 1, transform: "scale(0) rotate(45deg)" },
            ],
            { duration: SPARKLE2_MS, delay: INTRO.SPARKLE2_AT_MS },
          ),
        );
      }

      settleAnnotation(heroAnnotationRef.current, INTRO.ANNOTATION_AT_MS, post);
      postIntroRef.current.push(...post);

      // The lava blooms out of the moving first pill: the stage maps its
      // final centre to (1 − p)·dot + p·final, p = eased progress
      const bloom = veilStore.bloom({
        delayMs: INTRO.BLOOM_START_MS,
        durationMs: INTRO.BLOOM_DURATION_MS,
        origin: () => {
          const p = stageAnimation.effect?.getComputedTiming().progress ?? 1;
          return { x: lerp(d.x, c.x, p), y: lerp(d.y, c.y, p) };
        },
      });
      bloomRef.current = bloom;

      // Hand the page over in the same frame (spec §6.1)
      releaseIntroClasses();
      const taglineDelay = taglineRef.current ? (delays.get(taglineRef.current) ?? 0) : 0;
      setRole({ start: true, delayMs: taglineDelay });

      // Skip: the first pointer or key press plays the rest at 4× speed
      const skip = () => {
        removeSkipListeners();
        for (const animation of [...animations, ...post]) {
          animation.playbackRate = INTRO.SKIP_PLAYBACK_RATE;
        }
        bloom.setPlaybackRate(INTRO.SKIP_PLAYBACK_RATE);
        const elapsed = performance.now() - runStart;
        setRole({
          start: true,
          delayMs: Math.max(0, (taglineDelay - elapsed) / INTRO.SKIP_PLAYBACK_RATE),
        });
      };
      window.addEventListener("pointerdown", skip, { capture: true });
      window.addEventListener("keydown", skip, { capture: true });
      removeSkipListeners = () => {
        window.removeEventListener("pointerdown", skip, { capture: true });
        window.removeEventListener("keydown", skip, { capture: true });
      };

      // Done when the camera lands (~1800ms), not when every animation has
      try {
        await stageAnimation.finished;
      } catch {
        return; // cancelled
      }
      if (cancelled) return;
      removeSkipListeners();
      handBack();
      setIntroPhase("done");
      unlockScroll();
      // Release the stage's compositor layer — it ends at identity so the
      // cancel is invisible. The veil animations are deliberately NOT
      // cancelled here: they hold their end states until React unmounts the
      // overlay; cancelling now would flash it back for one frame.
      stageAnimation.cancel();
    };
    run();

    return () => {
      cancelled = true;
      unlockScroll();
      removeSkipListeners();
      handBack();
      for (const animation of animations) {
        animation.cancel();
      }
    };
  }, [introPhase]);

  // Dock a small skull into the navbar once the hero skull scrolls off screen
  useEffect(() => {
    const el = heroLogoRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    // Where the hero recedes (Hero's scroll timeline: supported, and motion
    // allowed) it sinks a little as it leaves, so the line sits lower to dock
    // at the same scroll position (~340px at 1440×900) as where it stays put
    const recedes =
      typeof CSS !== "undefined" &&
      CSS.supports("animation-timeline: scroll()") &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1];
        setHeroSkullVisible(entry?.isIntersecting ?? true);
      },
      { rootMargin: recedes ? "-80px 0px 0px 0px" : "-64px 0px 0px 0px", threshold: 0 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Desktop: hovering the wordmark replays its glint, at most every 4s
  const settled = introPhase === "done" || introPhase === "soft";
  const replayGlint = useCallback(() => {
    if (!settled || prefersReducedMotion()) return;
    if (!window.matchMedia("(hover: hover)").matches) return;
    const now = performance.now();
    if (now - lastGlintRef.current < GLINT_REPLAY_GAP_MS) return;
    lastGlintRef.current = now;
    playGlint(titleInkRef.current, 0);
  }, [settled]);

  // Use static data from ISR (no Convex subscription for anonymous visitors)
  const allLearnPosts = staticLearnPosts;
  const learnPosts = allLearnPosts?.filter((p) => p.contentType !== "news");

  // First 5 posts for the homepage explore peek (no shorts). Anything marked
  // "featured" leads, so the big card anchors the grid and the rest fill in
  // around it
  const peekPosts =
    learnPosts
      ?.filter((p) => !(Array.isArray(p.labels) && p.labels.includes("short")))
      ?.slice(0, 5) ?? [];
  const latestLearnPosts = [
    ...peekPosts.filter((p) => p.bentoSize === "featured"),
    ...peekPosts.filter((p) => p.bentoSize !== "featured"),
  ];

  // Use static data from ISR
  const projects = staticProjects;
  const featuredProjects =
    projects?.filter((p) => p.slug === "unloan" || p.slug === "flux" || p.slug === "compass") ?? [];

  // Compact projects grid under "work" — the full software/games gallery preview
  const compactProjects = staticAllSoftware;

  return (
    <>
      {/* Authenticated users see personalized dashboard */}
      <SignedIn>
        <AuthenticatedHome
          discordWidget={discordWidget}
          allWidgetPosts={allLearnPosts ?? undefined}
          featuredContent={staticFeaturedContent ?? undefined}
          featuredGames={staticFeaturedGames ?? undefined}
        />
      </SignedIn>

      {/* Non-authenticated users see the marketing homepage */}
      <SignedOut prePaint>
        <HomeVeil />
        <SiteNav
          variant="home"
          heroMarkVisible={heroSkullVisible}
          introRunning={introPhase === "zoom"}
          rippleTargets
        />

        <HeroFrame ref={heroFrameRef} aria-hidden="true" $visible={heroSkullVisible} />

        <StarScope>
          <StarField />
          <ZoomStage
            ref={zoomStageRef}
            data-zoom-stage=""
            data-camera={introPhase === "zoom" ? "" : undefined}
          >
            <Hero
              refs={heroRefs}
              restingGlow={settled}
              docked={!heroSkullVisible}
              subIndent={subIndent}
              role={role}
              onTitlePointerEnter={replayGlint}
            />
            <Explore posts={latestLearnPosts as BentoCardProps[]} />
            {FEATURES.consultancy && <Consultancy />}
            <Work featuredProjects={featuredProjects} compactProjects={compactProjects} />
            <Support />
            <HomeColophon />
          </ZoomStage>
        </StarScope>

        {/* Intro veil: shows the dot from the very first paint, then clears
            to hand off to the identically-framed first pill beneath it */}
        {(introPhase === "idle" || introPhase === "zoom") && (
          <IntroOverlay
            data-intro-overlay=""
            data-live={introPhase === "zoom" ? "" : undefined}
            aria-hidden="true"
          >
            {/* Plate, halo and dot are siblings, not nested: the plate clears
                while the dot stays at full opacity above it until its
                one-frame handoff to the page's first pill */}
            <IntroVeil ref={introVeilRef} />
            <IntroHalo ref={introHaloRef} />
            <IntroDot ref={introDotRef} />
          </IntroOverlay>
        )}
        <noscript>
          <style>{"[data-intro-overlay]{display:none!important}"}</style>
        </noscript>
      </SignedOut>
    </>
  );
}

/**
 * The hero's photo frame: an inset, rounded window of the train photo at a
 * whisper of opacity. Absolute (not fixed) so it scrolls away with the hero it
 * frames, and it fades out with the same signal that docks the skull into the
 * navbar.
 */
const HeroFrame = styled.div<{ $visible: boolean }>`
  position: absolute;
  top: 12px;
  left: 12px;
  right: 12px;
  height: min(86vh, 760px);
  border-radius: 28px;
  overflow: hidden;
  /* a 1920px, re-encoded copy of images/train.jpg (it shows at 6% opacity).
     The source carries an EXIF rotation: re-encode with it applied (sharp's
     .rotate()), or the light trails come out horizontal instead of vertical */
  background: url("/images/train-hero.jpg") center / cover no-repeat;
  opacity: ${(props) => (props.$visible ? HERO_FRAME_OPACITY : 0)};
  transition: opacity 0.5s var(--ease-silk);
  pointer-events: none;

  /* the photo is dark, so on cream it is lifted to a pale texture rather
     than a grey box */
  html[data-theme="light"] & {
    filter: brightness(1.9) saturate(0.55);
  }

  /* hidden under the intro veil until the pull-back washes it in */
  html.intro-pending & {
    opacity: 0;
  }

  @media (max-width: 650px) {
    top: 8px;
    left: 8px;
    right: 8px;
    height: min(70vh, 560px);
    border-radius: 20px;
  }
`;

/** Gives the star dust the page's full height without joining the zoom. The
 *  intro's camera must never widen the page: on phones, horizontal overflow
 *  grows the layout viewport (html's overflow-x: hidden doesn't stop that),
 *  which would re-centre the fixed veil and its dot mid-intro. */
const StarScope = styled.div`
  position: relative;
  overflow-x: clip;
`;

/** Wraps the page content so the intro can zoom the whole page outward */
const ZoomStage = styled.div`
  position: relative;
  transform-origin: 0 0;
`;

/* The veil only exists for a full intro: visible from first paint when the
   boot script marked one (intro-pending without intro-soft), then held by
   React for as long as the camera runs. Never shown under reduced motion,
   without JS, or on repeat visits. */
const IntroOverlay = styled.div`
  /* the dot: the wordmark's first pill as the camera first frames it. Whole
     pixels, so its box is never snapped and it is the pill's exact circle. */
  --intro-dot: 24px;
  position: fixed;
  inset: 0;
  z-index: 2000;
  display: none;
  align-items: center;
  justify-content: center;
  pointer-events: none;

  html.intro-pending:not(.intro-soft) &,
  &[data-live] {
    display: flex;
  }

  @media (max-width: 600px) {
    --intro-dot: 18px;
  }
`;

/* Tokens are correct before hydration, so the plate needs no media hacks */
const IntroVeil = styled.div`
  position: absolute;
  inset: 0;
  background: var(--bg);
`;

const haloIn = keyframes`
  from {
    opacity: 0;
    scale: 0.6;
  }
  to {
    opacity: ${HALO_OPACITY};
    scale: 1;
  }
`;

/** A soft rose bloom around the dot (clear well inside the dot, which hides
 *  that). Its glow breathes in on the ::before; the intro fades the box. */
const IntroHalo = styled.div`
  position: absolute;
  left: 50%;
  top: 50%;
  width: calc(var(--intro-dot) * 10);
  height: calc(var(--intro-dot) * 10);
  translate: -50% -50%;

  &::before {
    content: "";
    position: absolute;
    inset: 0;
    border-radius: 50%;
    background: radial-gradient(
      closest-side,
      transparent 7%,
      var(--glow-rose) 9.4%,
      color-mix(in srgb, var(--glow-rose) 35%, transparent) 42%,
      transparent
    );
    animation: ${haloIn} 520ms var(--ease-silk) both;
  }
`;

const dotBreath = keyframes`
  from {
    opacity: 0;
    scale: 0.35;
  }
  to {
    opacity: 1;
    scale: 1;
  }
`;

/* Same colour as the first pill, so the handoff is invisible: the wordmark's
   own gradient, framed to that pill's slice of it. The defaults come from
   Sixtyfour's metrics (pill height 0.1013em, top 0.26em on a 1em line); the
   intro sets the exact framing from its measurements before the cut. The
   dot breathes in on its ::before, so the cut (on the box) always wins. */
const IntroDot = styled.div`
  position: relative;
  z-index: 1; /* above the clearing plate */
  width: var(--intro-dot);
  height: var(--intro-dot);

  &::before {
    content: "";
    position: absolute;
    inset: 0;
    border-radius: 50%;
    background: var(--grad-wordmark) no-repeat;
    background-size: var(--intro-dot-grad-size, 100% calc(var(--intro-dot) / 0.1013));
    background-position: var(--intro-dot-grad-position, 0 calc(var(--intro-dot) * -0.26 / 0.1013));
    animation: ${dotBreath} 350ms var(--ease-silk) both;
  }
`;
