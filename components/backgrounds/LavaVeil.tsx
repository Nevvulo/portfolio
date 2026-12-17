"use client";

import { Mesh, Program, Renderer, Triangle } from "ogl";
import { useEffect, useRef } from "react";
import styled from "styled-components";
import { magnetGlow } from "@/components/effects/Magnetize";
import { EASE } from "@/constants/motion";
import type { ThemeMode } from "@/constants/theme";
import { parseCssEasing } from "@/lib/bezier";
import { veilStore } from "@/lib/veil-store";

/**
 * LavaVeil — the site-wide lava-lamp field behind every page (spec §4).
 *
 * One full-screen OGL triangle running a metaball shader at a quarter of CSS
 * resolution: warm pink and lilac wax that merges, splits and rises slowly,
 * with an in-shader luma guard so text contrast holds over its brightest
 * frame. Pages tune it through `useVeil`; the homepage intro blooms it out of
 * the skull through `veilStore.bloom`. Loaded with next/dynamic { ssr: false }
 * by SiteBackdrop, which owns the CSS fallback underneath it.
 */

// ─── Palette (§4.2) ─────────────────────────────────────────────────────────
// Colours are mixed in sRGB inside the shader, so these hexes are the actual
// on-screen stops. The luma limits are the contrast guard (§2.2): the field is
// scaled down until its luma is at most `lumaMax` (dark) and lifted towards
// white until it is at least `lumaMin` (light). `…Top` values apply at the top
// of the homepage (heroBoost), relaxing to the body values over 0.9 viewport
// of scroll. They sit a hair inside the spec's 0.30 / 0.24 / 0.86 so the §2.2
// minimums (--ink-faint and --rose over dark wax; --ink-faint, --rose, --lilac
// and --honey over light wax) really hold over the brightest wax.
export const VEIL_PALETTE: Record<
  ThemeMode,
  {
    base: string;
    halo: string;
    bodyA: string;
    bodyB: string;
    warm: string;
    lumaMaxTop: number;
    lumaMax: number;
    lumaMinTop: number;
    lumaMin: number;
  }
> = {
  dark: {
    base: "#140b17", // = --bg, so a held/unbloomed veil matches the intro plate
    halo: "#2a1233", // glow around the wax
    bodyA: "#6a2365", // pink wax
    bodyB: "#5a2a80", // lilac wax (kept on the warm side of violet, never indigo)
    warm: "#8a3550", // coral the wax warms towards (`warm`)
    lumaMaxTop: 0.292,
    lumaMax: 0.226,
    lumaMinTop: 0,
    lumaMin: 0,
  },
  light: {
    base: "#fbf6f3",
    halo: "#fbe6ee",
    bodyA: "#f6c3dc",
    bodyB: "#dccaf8",
    warm: "#ffd6bd",
    lumaMaxTop: 1,
    lumaMax: 1,
    lumaMinTop: 0.82,
    lumaMin: 0.89,
  },
};

// ─── Tuning (§4.3) ──────────────────────────────────────────────────────────
const DPR_DESKTOP = 0.25; // render scale vs CSS px (~81k fragments at 1440×900)
const DPR_MOBILE = 0.2;
const BLOBS_DESKTOP = 6;
const BLOBS_MOBILE = 4;
const MOBILE_MAX_WIDTH = 767;
const FRAME_MS_DESKTOP = 15; // ≤ 60fps — skip rAF ticks that come sooner
const FRAME_MS_MOBILE = 31; // ≤ 30fps
const SMOOTHING_S = 0.5; // time constant for every scroll/settings-driven uniform
const PARALLAX = 0.12; // wax drift per viewport scrolled
const TIME_WRAP_S = 3600;
const TIME_WRAP_FADE_S = 0.8; // fade to the base plate around the hourly wrap so it never pops
const STATIC_TIME_S = 17; // the single frame shown under reduced motion / low power, and where a session starts
const THEME_FADE_MS = 600;
const CURSOR_FOLLOW = 2.5; // k = 1 − exp(−dt × 2.5)
const CURSOR_RAMP_IN_MS = 600;
const CURSOR_RAMP_OUT_MS = 1000;
const CURSOR_IDLE_MS = 3000;
const CURSOR_SNAP_BELOW = 0.01; // a ball fainter than this reappears at the pointer instead of gliding
const RESIZE_DEBOUNCE_MS = 150;
const RESIZE_IGNORE_HEIGHT = 0.15; // height-only changes below this are the iOS URL bar
const SCROLLEND_THROTTLE_MS = 250; // static frames re-render at most 4×/s
// The field clock belongs to the session: it advances only while the veil is
// live, and is handed across the full page loads between the App and Pages
// routers so the next document continues the same lava
const CLOCK_KEY = "nevulo-veil-clock";
const CLOCK_GAP_MAX_S = 5; // travel added for the time between documents, at most

const VERTEX = /* glsl */ `
attribute vec2 position;
varying vec2 vUv;
void main() {
  vUv = position * 0.5 + 0.5;
  gl_Position = vec4(position, 0.0, 1.0);
}
`;

// §4.4, ported to strict GLSL ES 1.00. Changes from the spec listing:
// - precision falls back to mediump without GL_FRAGMENT_PRECISION_HIGH
// - the blob loop has no uniform-dependent `break`: blobs past uBlobCount are
//   masked out (and fade smoothly if the count changes on resize)
// - wax is vertically periodic (WAX_PERIOD, nearest-image distance) so the
//   upward parallax drift never scrolls a long page clean out of lava
// - the cursor ball is placed in screen space, not shifted by the parallax
// - the bloom radius always reaches the farthest corner, whatever the origin
//   and aspect ratio
const FRAGMENT = /* glsl */ `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform vec2 uRes;
uniform float uTime;
uniform float uScroll;
uniform float uWarm;
uniform float uIntensity;
uniform float uBloom;
uniform float uLumaMax;
uniform float uLumaMin;
uniform float uBlobCount;
uniform vec2 uOrigin;   // bloom centre, uv (y up)
uniform vec3 uPointer;  // xy uv, z strength 0..1
uniform vec3 uBase;
uniform vec3 uHalo;
uniform vec3 uBodyA;
uniform vec3 uBodyB;
uniform vec3 uWarmCol;
varying vec2 vUv;

const float WAX_PERIOD = 1.6;
const float FIELD_TINT = 0.38;   // how far the base gradient leans into the wax hues
const float WAX_PRESENCE = 0.1;  // the blobs, as a fraction of a solid wax fill

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
  for (int i = 0; i < 4; i++) {
    v += a * vnoise(p);
    p = m * p;
    a *= 0.5;
  }
  return v;
}

float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }

void main() {
  float asp = uRes.x / uRes.y;
  float t = uTime;
  vec2 s = (vUv - 0.5) * vec2(asp, 1.0);
  vec2 p = s - vec2(0.0, uScroll);
  vec2 q = vec2(fbm(p * 0.9 + vec2(0.0, t * 0.018)), fbm(p * 0.9 + vec2(5.2, 1.3) - t * 0.015));
  vec2 w = p + 0.5 * (q - 0.5);

  // Lava-lamp wax: each blob owns a lane across the width and mostly rises and
  // sinks within it (78–140s round trips, ~25–45px/s at its fastest), with a
  // slow sideways sway. Mixed sizes so neighbours merge and split unevenly
  // instead of reading as a row of equal circles.
  float F = 0.0;
  for (int i = 0; i < 6; i++) {
    float fi = float(i);
    float on = clamp(uBlobCount - fi, 0.0, 1.0);
    float lane = fract(fi * 0.618 + 0.13) - 0.5;
    float ph = t * (0.045 + 0.007 * fi) + fi * 2.3;
    vec2 c = vec2(
      lane * asp * 0.92 + 0.11 * asp * sin(t * (0.021 + 0.004 * fi) + fi * 1.7),
      0.58 * sin(ph)
    );
    float r = (0.2 + 0.1 * fract(fi * 0.731 + 0.2)) * (1.0 + 0.1 * sin(t * 0.031 + fi * 3.1));
    vec2 d = w - c;
    d.y = mod(d.y + 0.5 * WAX_PERIOD, WAX_PERIOD) - 0.5 * WAX_PERIOD;
    d.y *= 1.0 - 0.16 * abs(cos(ph)); // stretch tall while travelling fastest
    F += on * r * r / (dot(d, d) + 0.0015);
  }
  vec2 pd = w + vec2(0.0, uScroll) - (uPointer.xy - 0.5) * vec2(asp, 1.0);
  F += uPointer.z * 0.0121 / (dot(pd, pd) + 0.0015);

  // Wax edges ramp over a wide band of the field so blobs melt into the
  // background instead of sitting on it as discs
  float halo = smoothstep(0.2, 1.6, F);
  float wax = smoothstep(0.6, 3.2, F);
  vec3 body = mix(uBodyA, uBodyB, smoothstep(0.3, 0.7, fbm(w * 2.0 - t * 0.02)));
  body = mix(body, uWarmCol, uWarm * 0.6);
  // The field itself: a faded diagonal gradient from faint violet to faint
  // pink that slowly breathes, so the page reads dark-but-vibrant on its own
  float diag = smoothstep(-0.8, 0.8, dot(s, vec2(0.78, -0.62)) + 0.25 * sin(t * 0.017));
  vec3 col = mix(mix(uBase, uBodyB, FIELD_TINT), mix(uBase, uBodyA, FIELD_TINT), diag);
  // A slow noise-gradient wash drifting over it, faintly tinted with the wax
  float wash = smoothstep(0.25, 0.85, fbm(p * 0.55 + vec2(t * 0.012, -t * 0.009)));
  vec3 washCol = mix(uHalo, mix(uBodyA, uBodyB, fbm(p * 1.1 - vec2(t * 0.01, t * 0.013) + 3.7)), 0.3);
  col = mix(col, washCol, wash * 0.55);
  // The wax: large, very spread-out glows at a whisper of presence
  col = mix(col, uHalo, halo * WAX_PRESENCE * 1.2);
  col = mix(col, body, wax * WAX_PRESENCE);
  // Mottled noise over the whole field: soft cloud texture that keeps the
  // gradient from reading as clean and flat. Troughs sink toward the halo tint
  // and crests lift toward the wax, so it never greys out the light cream
  float mottle = fbm(w * 4.2 + vec2(t * 0.035, -t * 0.028)) - 0.5;
  col = mix(col, uHalo, clamp(-mottle, 0.0, 1.0) * 0.9);
  col = mix(col, body, clamp(mottle, 0.0, 1.0) * 0.45);

  vec2 o = (uOrigin - 0.5) * vec2(asp, 1.0);
  float reach = max(2.2, length(abs(o) + vec2(0.5 * asp, 0.5)) + 0.6);
  float R = uBloom * reach;
  float bloom = 1.0 - smoothstep(R - 0.6, R, length(s - o));
  float vig = 1.0 - smoothstep(0.35, 1.25, length((vUv - 0.5) * vec2(asp * 0.85, 1.0)));
  col = mix(uBase, col, uIntensity * bloom * mix(0.6, 1.0, vig));

  float l = luma(col);
  col *= min(1.0, uLumaMax / max(l, 0.0001));                                          // dark guard
  l = luma(col);
  col = mix(col, vec3(1.0), clamp((uLumaMin - l) / max(1.0 - l, 0.0001), 0.0, 1.0));  // light floor
  col += (hash(gl_FragCoord.xy) - 0.5) * (1.5 / 255.0);                                // dither
  gl_FragColor = vec4(col, 1.0);
}
`;

type Vec3 = [number, number, number];
type ColorKey = "base" | "halo" | "bodyA" | "bodyB" | "warm";
type ScalarKey = "lumaMaxTop" | "lumaMax" | "lumaMinTop" | "lumaMin";
type ParsedPalette = Record<ColorKey, Vec3> & Record<ScalarKey, number>;

const COLOR_KEYS: readonly ColorKey[] = ["base", "halo", "bodyA", "bodyB", "warm"];
const SCALAR_KEYS: readonly ScalarKey[] = [
  "lumaMaxTop",
  "lumaMax",
  "lumaMinTop",
  "lumaMin",
];

function hexToVec3(hex: string): Vec3 {
  const n = Number.parseInt(hex.replace("#", ""), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

function parsePalette(mode: ThemeMode): ParsedPalette {
  const source = VEIL_PALETTE[mode];
  const out = {} as ParsedPalette;
  for (const key of COLOR_KEYS) out[key] = hexToVec3(source[key]);
  for (const key of SCALAR_KEYS) out[key] = source[key];
  return out;
}

function clonePalette(palette: ParsedPalette): ParsedPalette {
  const out = { ...palette };
  for (const key of COLOR_KEYS) out[key] = [...palette[key]];
  return out;
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smoothstep = (e0: number, e1: number, x: number) => {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};
const themeEase = parseCssEasing(EASE.sway);

/** Field time in seconds, wrapped to [0, TIME_WRAP_S) */
const wrapTime = (s: number) => ((s % TIME_WRAP_S) + TIME_WRAP_S) % TIME_WRAP_S;

interface SavedClock {
  time: number;
  savedAt: number; // Date.now()
  live: boolean;
}

/** The session's field time: the previous document's, or a fresh start */
function readClock(): number {
  try {
    const saved: Partial<SavedClock> | null = JSON.parse(
      sessionStorage.getItem(CLOCK_KEY) ?? "null",
    );
    const { time, savedAt, live } = saved ?? {};
    if (
      typeof time === "number" &&
      typeof savedAt === "number" &&
      Number.isFinite(time + savedAt)
    ) {
      // A live veil kept flowing while the next document loaded
      const gapS = live ? Math.min(CLOCK_GAP_MAX_S, Math.max(0, (Date.now() - savedAt) / 1000)) : 0;
      return wrapTime(time + gapS);
    }
  } catch {
    // Storage blocked (private window, sandboxed preview) or unreadable: start fresh
  }
  return STATIC_TIME_S;
}

function writeClock(clock: SavedClock) {
  try {
    sessionStorage.setItem(CLOCK_KEY, JSON.stringify(clock));
  } catch {
    // Storage blocked or full: the next document starts a fresh clock
  }
}

/**
 * Wire the veil to a canvas. Returns the teardown. Safe to call again on the
 * same canvas after teardown (StrictMode's simulated remount): the live WebGL
 * context is reused, and is only released once the canvas leaves the DOM. If
 * wiring fails part-way it unwinds itself and the CSS fallback stays.
 */
function mountVeil(canvas: HTMLCanvasElement): () => void {
  const root = document.documentElement;
  const reducedMq = window.matchMedia("(prefers-reduced-motion: reduce)");
  const noHoverMq = window.matchMedia("(hover: none)");
  const lightMq = window.matchMedia("(prefers-color-scheme: light)");
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  const cores = navigator.hardwareConcurrency;
  const lowPower = !!connection?.saveData || (cores > 0 && cores <= 4);

  let disposed = false;
  let raf = 0;
  let renderer: Renderer | null = null;
  let program: Program | null = null;
  let geometry: Triangle | null = null;
  let mesh: Mesh | null = null;
  let contextLost = false;
  let hidden = document.hidden;
  let hasDrawn = false;
  let lastDraw = 0;
  let dirty = true;

  // Layout (CSS px of the canvas = the fixed backdrop)
  let cssW = 0;
  let cssH = 0;
  let mobile = false;
  let docHeight = root.scrollHeight;

  // Clock: the session's field time (CLOCK_KEY), and whether live frames are advancing it
  let clock = readClock();
  let clockLive = false;
  const saveClock = () => writeClock({ time: clock, savedAt: Date.now(), live: clockLive });

  // Smoothed scalars (lerped towards their targets every frame)
  const cur = { intensity: 0, warm: 0, scroll: 0, progress: 0, boost: 0, blobs: BLOBS_DESKTOP };

  // Theme: palette cross-fades from `fadeFrom` to `fadeTo`
  const readMode = (): ThemeMode => {
    const attr = root.dataset.theme;
    if (attr === "light" || attr === "dark") return attr;
    return lightMq.matches ? "light" : "dark";
  };
  let mode = readMode();
  let fadeFrom = parsePalette(mode);
  let fadeTo = fadeFrom;
  let fadeStart = Number.NEGATIVE_INFINITY;
  const palette = clonePalette(fadeFrom);

  // Cursor ball (viewport CSS px)
  const pointer = {
    x: 0,
    y: 0,
    targetX: 0,
    targetY: 0,
    strength: 0,
    lastMove: Number.NEGATIVE_INFINITY,
  };

  const uniforms = {
    uRes: { value: [1, 1] },
    uTime: { value: STATIC_TIME_S },
    uScroll: { value: 0 },
    uWarm: { value: 0 },
    uIntensity: { value: 0 },
    uBloom: { value: 1 },
    uLumaMax: { value: 1 },
    uLumaMin: { value: 0 },
    uBlobCount: { value: BLOBS_DESKTOP },
    uOrigin: { value: [0.5, 0.5] },
    uPointer: { value: [0.5, 0.5, 0] },
    uBase: { value: palette.base },
    uHalo: { value: palette.halo },
    uBodyA: { value: palette.bodyA },
    uBodyB: { value: palette.bodyB },
    uWarmCol: { value: palette.warm },
  };

  const isStaticMode = () =>
    reducedMq.matches || lowPower || veilStore.getSettings().motion === "still";

  function requestTick() {
    dirty = true;
    if (!raf && !disposed) raf = requestAnimationFrame(tick);
  }

  // ── GL lifecycle ──────────────────────────────────────────────────────────
  function releaseGl() {
    if (!contextLost) {
      if (program) {
        // ogl's Program.remove() leaves its shaders behind
        program.gl.deleteShader(program.vertexShader);
        program.gl.deleteShader(program.fragmentShader);
        program.remove();
      }
      geometry?.remove();
    }
    renderer = null;
    program = null;
    geometry = null;
    mesh = null;
  }

  function initGl(): boolean {
    const attributes: WebGLContextAttributes = {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      premultipliedAlpha: false,
      preserveDrawingBuffer: false,
      powerPreference: "low-power",
    };
    // Probe first: ogl throws on a null context. Same attributes, so ogl gets this context back
    const probe = canvas.getContext("webgl2", attributes) ?? canvas.getContext("webgl", attributes);
    if (!probe || probe.isContextLost()) return false;
    try {
      renderer = new Renderer({ canvas, ...attributes, autoClear: false, dpr: DPR_DESKTOP });
      const gl = renderer.gl;
      geometry = new Triangle(gl);
      program = new Program(gl, {
        vertex: VERTEX,
        fragment: FRAGMENT,
        uniforms,
        depthTest: false,
        depthWrite: false,
        cullFace: false,
      });
      if (!gl.getProgramParameter(program.program, gl.LINK_STATUS))
        throw new Error("LavaVeil shader failed to link");
      mesh = new Mesh(gl, { geometry, program });
    } catch (error) {
      console.warn("LavaVeil: WebGL unavailable, keeping the CSS fallback", error);
      releaseGl();
      return false;
    }
    applySize(true);
    return true;
  }

  function applySize(force: boolean) {
    // Measure the backdrop, not the canvas: ogl's constructor pins the canvas to 300×150px
    const host = canvas.parentElement;
    const w = host?.clientWidth || window.innerWidth;
    const h = host?.clientHeight || window.innerHeight;
    if (!force && w === cssW && cssH > 0 && Math.abs(h - cssH) / cssH < RESIZE_IGNORE_HEIGHT)
      return;
    cssW = w;
    cssH = h;
    mobile = noHoverMq.matches || w <= MOBILE_MAX_WIDTH;
    if (renderer) {
      renderer.dpr = mobile ? DPR_MOBILE : DPR_DESKTOP;
      renderer.setSize(w, h);
      // setSize pins px sizes; keep the canvas fluid inside the fixed backdrop
      canvas.style.width = "100%";
      canvas.style.height = "100%";
    }
    uniforms.uRes.value = [w, h];
    docHeight = root.scrollHeight;
    requestTick();
  }

  // ── Frame ─────────────────────────────────────────────────────────────────
  function fieldTime(dt: number, staticMode: boolean): number {
    if (reducedMq.matches || lowPower) {
      clockLive = false;
      return STATIC_TIME_S;
    }
    // Only live frames advance the clock: "still" holds wherever the lava was, and
    // going live again resumes from there, so neither direction pops the composition
    clockLive = !staticMode;
    if (clockLive) clock = wrapTime(clock + dt);
    return clock;
  }

  /** Update every uniform for this frame. Returns true once nothing is still easing. */
  function update(now: number, dt: number, snap: boolean, staticMode: boolean): boolean {
    const settings = veilStore.getSettings();
    const viewportH = window.innerHeight || cssH || 1;
    const scrollY = Math.max(0, window.scrollY);
    const progressT = smoothstep(0, 0.9, scrollY / viewportH);
    const targets = {
      intensity: settings.intensity * mix(1, settings.dimTo, progressT),
      warm:
        settings.warm === "scroll"
          ? smoothstep(0.55, 0.95, scrollY / Math.max(1, docHeight - viewportH))
          : clamp01(settings.warm),
      scroll: staticMode ? 0 : (scrollY / viewportH) * PARALLAX,
      progress: progressT,
      boost: settings.heroBoost ? 1 : 0,
      blobs: mobile ? BLOBS_MOBILE : BLOBS_DESKTOP,
    };

    const k = snap ? 1 : 1 - Math.exp(-dt / SMOOTHING_S);
    let settled = true;
    for (const key of Object.keys(cur) as (keyof typeof cur)[]) {
      const next = cur[key] + (targets[key] - cur[key]) * k;
      cur[key] = Math.abs(targets[key] - next) < 0.001 ? targets[key] : next;
      if (cur[key] !== targets[key]) settled = false;
    }

    // Theme cross-fade
    const fade = snap ? 1 : themeEase(clamp01((now - fadeStart) / THEME_FADE_MS));
    for (const key of COLOR_KEYS) {
      const out = palette[key];
      for (let i = 0; i < 3; i++) out[i] = mix(fadeFrom[key][i] ?? 0, fadeTo[key][i] ?? 0, fade);
    }
    for (const key of SCALAR_KEYS) palette[key] = mix(fadeFrom[key], fadeTo[key], fade);
    if (fade < 1) settled = false;

    // Cursor ball: trails the pointer, or snaps onto a Magnetize latch
    const cursorOn = !staticMode && settings.cursor && !noHoverMq.matches;
    let strengthTarget = 0;
    if (cursorOn && now - pointer.lastMove < CURSOR_IDLE_MS) {
      let tx = pointer.targetX;
      let ty = pointer.targetY;
      let scale = 1;
      const latched = magnetGlow.active;
      if (latched?.el.isConnected) {
        const rect = latched.el.getBoundingClientRect();
        tx = rect.left + rect.width / 2;
        ty = rect.top + rect.height / 2;
        scale = latched.scale;
      }
      if (pointer.strength < CURSOR_SNAP_BELOW) {
        // Faded out: ramp back in where the pointer is now, never glide over from where it left
        pointer.x = tx;
        pointer.y = ty;
      } else {
        const follow = 1 - Math.exp(-dt * CURSOR_FOLLOW);
        pointer.x += (tx - pointer.x) * follow;
        pointer.y += (ty - pointer.y) * follow;
      }
      strengthTarget = scale;
    }
    if (snap && !cursorOn) pointer.strength = 0;
    const ramp =
      (dt * 1000) / (strengthTarget > pointer.strength ? CURSOR_RAMP_IN_MS : CURSOR_RAMP_OUT_MS);
    pointer.strength += Math.max(-ramp, Math.min(ramp, strengthTarget - pointer.strength));
    if (pointer.strength !== strengthTarget) settled = false;

    // Bloom (homepage intro); held flat until it starts
    const bloom = veilStore.getBloom();
    if (bloom.value < 1) settled = false;

    const time = fieldTime(dt, staticMode);
    const wrapFade = staticMode
      ? 1
      : smoothstep(0, TIME_WRAP_FADE_S, Math.min(time, TIME_WRAP_S - time));
    const lumaMaxTop = mix(palette.lumaMax, palette.lumaMaxTop, cur.boost);
    const lumaMinTop = mix(palette.lumaMin, palette.lumaMinTop, cur.boost);

    uniforms.uTime.value = time;
    uniforms.uScroll.value = cur.scroll;
    uniforms.uWarm.value = cur.warm;
    uniforms.uIntensity.value = cur.intensity * wrapFade;
    uniforms.uBlobCount.value = cur.blobs;
    uniforms.uLumaMax.value = mix(lumaMaxTop, palette.lumaMax, cur.progress);
    uniforms.uLumaMin.value = mix(lumaMinTop, palette.lumaMin, cur.progress);
    uniforms.uBloom.value = bloom.value;
    const origin = uniforms.uOrigin.value;
    origin[0] = bloom.origin ? bloom.origin.x / (cssW || 1) : 0.5;
    origin[1] = bloom.origin ? 1 - bloom.origin.y / (cssH || 1) : 0.5;
    const ball = uniforms.uPointer.value;
    ball[0] = pointer.x / (cssW || 1);
    ball[1] = 1 - pointer.y / (cssH || 1);
    ball[2] = pointer.strength;
    return settled;
  }

  function tick(now: number) {
    raf = 0;
    if (disposed || contextLost || hidden || !renderer || !mesh) return;

    const staticMode = isStaticMode();
    const frameMs = mobile ? FRAME_MS_MOBILE : FRAME_MS_DESKTOP;
    if (hasDrawn && now - lastDraw < frameMs) {
      raf = requestAnimationFrame(tick);
      return;
    }

    const dt = hasDrawn ? Math.min(0.1, (now - lastDraw) / 1000) : 0;
    const snap = !hasDrawn || reducedMq.matches;
    const settled = update(now, dt, snap, staticMode);
    renderer.render({ scene: mesh });
    lastDraw = now;
    dirty = false;
    if (!hasDrawn) {
      hasDrawn = true;
      canvas.dataset.ready = "true";
    }

    // Live: run until the page asks for intensity 0 and it has faded out.
    // Static: run only while something is still easing (bloom, theme, settings).
    const paused = veilStore.getSettings().intensity === 0 && cur.intensity === 0;
    const keepGoing = staticMode ? !settled : !paused || !settled;
    if ((keepGoing || dirty) && !raf) raf = requestAnimationFrame(tick);
  }

  // ── Events ────────────────────────────────────────────────────────────────
  let resizeTimer: ReturnType<typeof setTimeout> | undefined;
  const onResize = () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => applySize(false), RESIZE_DEBOUNCE_MS);
  };

  const onTheme = () => {
    const next = readMode();
    if (next === mode) return;
    mode = next;
    fadeFrom = clonePalette(palette);
    fadeTo = parsePalette(next);
    fadeStart = hasDrawn && !reducedMq.matches ? performance.now() : Number.NEGATIVE_INFINITY;
    requestTick();
  };

  const onVisibility = () => {
    hidden = document.hidden;
    if (hidden) saveClock();
    else requestTick();
  };

  const onPointerMove = (event: PointerEvent) => {
    if (event.pointerType === "touch") return;
    pointer.targetX = event.clientX;
    pointer.targetY = event.clientY;
    pointer.lastMove = performance.now();
  };
  const onPointerOut = (event: MouseEvent) => {
    if (!event.relatedTarget) pointer.lastMove = Number.NEGATIVE_INFINITY;
  };

  // Static frames still follow scroll (dimming, warmth), re-rendered when scrolling settles
  let lastScrollRender = 0;
  let scrollTimer: ReturnType<typeof setTimeout> | undefined;
  const onScrollSettled = () => {
    if (!isStaticMode() || scrollTimer) return;
    const wait = SCROLLEND_THROTTLE_MS - (performance.now() - lastScrollRender);
    scrollTimer = setTimeout(
      () => {
        scrollTimer = undefined;
        lastScrollRender = performance.now();
        requestTick();
      },
      Math.max(0, wait),
    );
  };
  const supportsScrollEnd = "onscrollend" in window;
  let scrollIdleTimer: ReturnType<typeof setTimeout> | undefined;
  const onScroll = () => {
    clearTimeout(scrollIdleTimer);
    scrollIdleTimer = setTimeout(onScrollSettled, 120);
  };

  const onContextLost = (event: Event) => {
    event.preventDefault(); // allow a restore
    contextLost = true;
    cancelAnimationFrame(raf);
    raf = 0;
    releaseGl();
    hasDrawn = false;
    delete canvas.dataset.ready; // the CSS fallback shows through until restored
  };
  const onContextRestored = () => {
    contextLost = false;
    if (!disposed && initGl()) requestTick();
  };

  const onModeChange = () => requestTick();

  // ── Wiring ────────────────────────────────────────────────────────────────
  let themeObserver: MutationObserver | undefined;
  let sizeObserver: ResizeObserver | undefined;
  let unsubscribe: (() => void) | undefined;

  // Safe on a partly wired veil (see the catch below)
  function teardown() {
    saveClock();
    disposed = true;
    cancelAnimationFrame(raf);
    raf = 0;
    clearTimeout(resizeTimer);
    clearTimeout(scrollTimer);
    clearTimeout(scrollIdleTimer);
    unsubscribe?.();
    themeObserver?.disconnect();
    sizeObserver?.disconnect();
    window.removeEventListener("resize", onResize);
    document.removeEventListener("visibilitychange", onVisibility);
    window.removeEventListener("pagehide", saveClock);
    window.removeEventListener("pointermove", onPointerMove);
    document.removeEventListener("mouseout", onPointerOut);
    window.removeEventListener("scrollend", onScrollSettled);
    window.removeEventListener("scroll", onScroll);
    reducedMq.removeEventListener("change", onModeChange);
    lightMq.removeEventListener("change", onTheme);
    canvas.removeEventListener("webglcontextlost", onContextLost);
    canvas.removeEventListener("webglcontextrestored", onContextRestored);

    const gl = renderer?.gl as WebGLRenderingContextBase | undefined;
    releaseGl();
    // A real unmount detaches the canvas: drop its context now rather than at GC.
    // StrictMode's simulated unmount keeps it attached, and the next mount reuses it.
    if (gl) {
      setTimeout(() => {
        if (!canvas.isConnected && !gl.isContextLost())
          gl.getExtension("WEBGL_lose_context")?.loseContext();
      }, 0);
    }
  }

  try {
    themeObserver = new MutationObserver(onTheme);
    themeObserver.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    // Page height feeds `warm: "scroll"`; observe it instead of reading layout every frame
    sizeObserver = new ResizeObserver(() => {
      docHeight = root.scrollHeight;
    });
    sizeObserver.observe(root);
    sizeObserver.observe(document.body);
    unsubscribe = veilStore.subscribe(requestTick);
    window.addEventListener("resize", onResize, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    // Hand the clock to the next document (a full load between the two routers)
    window.addEventListener("pagehide", saveClock);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("mouseout", onPointerOut, { passive: true });
    if (supportsScrollEnd) window.addEventListener("scrollend", onScrollSettled, { passive: true });
    else window.addEventListener("scroll", onScroll, { passive: true });
    reducedMq.addEventListener("change", onModeChange);
    lightMq.addEventListener("change", onTheme);
    canvas.addEventListener("webglcontextlost", onContextLost);
    canvas.addEventListener("webglcontextrestored", onContextRestored);

    if (initGl()) requestTick();
  } catch (error) {
    // Decoration only: unwind and leave the CSS fallback showing rather than throw at the page
    teardown();
    console.warn("LavaVeil: failed to start, keeping the CSS fallback", error);
    return () => {};
  }

  return teardown;
}

export default function LavaVeil() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    return mountVeil(canvas);
  }, []);

  return <Canvas ref={canvasRef} aria-hidden="true" />;
}

const Canvas = styled.canvas`
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  opacity: 0;
  transition: opacity 600ms var(--ease-silk);

  &[data-ready="true"] {
    opacity: 1;
  }
`;
