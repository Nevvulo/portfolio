"use client";

import { type ReactNode, useEffect, useRef } from "react";

/**
 * Magnetize — iPadOS-style cursor magnetisation for any interactable element.
 *
 * Wraps its child in a `display: contents` element so grids/flex layouts are
 * unaffected, then drives the effect imperatively on the child itself:
 *
 * - near the element (mouse only): a rose shimmer ring lights up along the
 *   border, following the cursor (`shimmer`)
 * - hovered: the element "latches on", translating up to ±`strength`px with
 *   the cursor (`move`), and the lava's cursor glow narrows onto it (`glow`)
 *
 * All instances share ONE pointermove listener and one rAF-batched update.
 * Touch devices (`hover: none`) never activate anything.
 */

type GlowMode = "narrow" | "snap" | "none";

interface MagnetizeProps {
  children: ReactNode;
  /** Translate with the cursor while hovered. Disable for functional surfaces (forms). */
  move?: boolean;
  /** Border shimmer when the cursor is near — for cards. */
  shimmer?: boolean;
  /** Fill the child's SVG icons rose while latched (hero socials). */
  fill?: boolean;
  /** Max translation in px on each axis while latched. */
  strength?: number;
  /** Distance in px from the border at which the shimmer starts. */
  proximity?: number;
  /** How the lava's cursor glow reacts on latch: narrow onto the element, snap tight, or ignore. */
  glow?: GlowMode;
  disabled?: boolean;
}

interface MagnetizeOptions {
  move: boolean;
  shimmer: boolean;
  fill: boolean;
  strength: number;
  proximity: number;
  glow: GlowMode;
}

interface Entry {
  /** The display:contents wrapper — used to (re)acquire the real target. */
  wrapper: HTMLElement;
  el: HTMLElement | null;
  /** The element the ring/highlight attaches to — the box that carries the
      border-radius, which may be a child of the layout target (link wrappers). */
  visual: HTMLElement | null;
  ring: HTMLSpanElement | null;
  opts: MagnetizeOptions;
  hovered: boolean;
  tx: number;
  ty: number;
}

/**
 * Read by LavaVeil's cursor ball: when set, the glow targets the element's
 * centre and scales its strength by `scale` instead of following the raw
 * cursor.
 */
export const magnetGlow: {
  active: { el: HTMLElement; scale: number } | null;
} = { active: null };

const GLOW_SCALE: Record<GlowMode, number> = { narrow: 0.55, snap: 0.28, none: 1 };

const STYLE_ID = "magnetize-styles";
/* Rosewater ring (spec §10.4). The dark values are the spec's; light mode
   swaps to deeper rose/lilac so the shimmer still reads on a pale page. */
const CSS = `
:root, [data-theme="dark"] {
  --mag-ring-near: rgba(255, 228, 244, 0.85);
  --mag-ring-near-mid: rgba(245, 163, 199, 0.4);
  --mag-ring-hover: rgba(255, 236, 248, 0.95);
  --mag-ring-hover-mid: rgba(201, 177, 255, 0.55);
}
[data-theme="light"] {
  --mag-ring-near: rgba(232, 106, 166, 0.7);
  --mag-ring-near-mid: rgba(209, 71, 127, 0.28);
  --mag-ring-hover: rgba(232, 106, 166, 0.85);
  --mag-ring-hover-mid: rgba(138, 92, 224, 0.4);
}
@media (prefers-color-scheme: light) {
  :root:not([data-theme]) {
    --mag-ring-near: rgba(232, 106, 166, 0.7);
    --mag-ring-near-mid: rgba(209, 71, 127, 0.28);
    --mag-ring-hover: rgba(232, 106, 166, 0.85);
    --mag-ring-hover-mid: rgba(138, 92, 224, 0.4);
  }
}
.mag-ring {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  padding: 1px;
  pointer-events: none;
  z-index: 6;
  background: radial-gradient(
    220px circle at var(--mag-mx, 50%) var(--mag-my, 50%),
    var(--mag-ring-near),
    var(--mag-ring-near-mid) 45%,
    transparent 72%
  );
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite: xor;
  mask-composite: exclude;
  opacity: var(--mag-near, 0);
}
.mag-hover > .mag-ring {
  background: radial-gradient(
    150px circle at var(--mag-mx, 50%) var(--mag-my, 50%),
    var(--mag-ring-hover),
    var(--mag-ring-hover-mid) 50%,
    transparent 78%
  );
}
/* a longer, softer follow: the card drifts after the cursor with some mass */
.mag-move {
  transition: translate 0.6s cubic-bezier(0.22, 1, 0.36, 1);
}
.mag-fill svg {
  transition: color 0.25s var(--ease-silk);
}
.mag-fill.mag-hover svg {
  color: var(--rose-fill, #f5a3c7) !important;
}
`;

const entries = new Set<Entry>();
let listening = false;
let allowMove = true;
let lastX = -1e4;
let lastY = -1e4;
let frame = 0;

function ensureStyles() {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = CSS;
  document.head.appendChild(style);
}

function scheduleUpdate() {
  if (frame) return;
  frame = requestAnimationFrame(() => {
    frame = 0;
    for (const entry of entries) updateEntry(entry, lastX, lastY);
  });
}

function onPointerMove(e: PointerEvent) {
  lastX = e.clientX;
  lastY = e.clientY;
  scheduleUpdate();
}

function ensureListeners() {
  if (listening) return;
  listening = true;
  window.addEventListener("pointermove", onPointerMove, { passive: true });
  // Capture-phase so inner scroll containers also refresh element positions
  window.addEventListener("scroll", scheduleUpdate, { passive: true, capture: true });
  window.addEventListener("resize", scheduleUpdate, { passive: true });
}

function releaseEl(entry: Entry) {
  const el = entry.el;
  if (!el) return;
  entry.ring?.remove();
  entry.ring = null;
  entry.visual?.classList.remove("mag-hover");
  entry.visual = null;
  el.classList.remove("mag-target", "mag-move", "mag-fill", "mag-hover");
  el.style.removeProperty("translate");
  el.style.removeProperty("--mag-near");
  el.style.removeProperty("--mag-mx");
  el.style.removeProperty("--mag-my");
  if (magnetGlow.active?.el === el) magnetGlow.active = null;
  entry.el = null;
  entry.hovered = false;
  entry.tx = 0;
  entry.ty = 0;
}

/**
 * (Re)acquire the wrapper's first element child as the effect target. Children
 * can be swapped by React re-renders (e.g. a form replaced by its success
 * state) — when the old node leaves the DOM we lazily rebind to the new one.
 */
function bindEl(entry: Entry): HTMLElement | null {
  if (entry.el?.isConnected) return entry.el;
  releaseEl(entry);
  const el = entry.wrapper.firstElementChild as HTMLElement | null;
  if (!el) return null;
  entry.el = el;
  el.classList.add("mag-target");
  if (entry.opts.move && allowMove) el.classList.add("mag-move");
  if (entry.opts.fill) el.classList.add("mag-fill");

  // Cards often keep their radius on an inner element (a link wrapper around a
  // rounded card, stretched taller by the grid) — attach the ring to the box
  // that actually carries the border-radius so the shimmer hugs the card
  let visual = el;
  if (getComputedStyle(el).borderRadius === "0px") {
    const child = el.firstElementChild as HTMLElement | null;
    if (child && getComputedStyle(child).borderRadius !== "0px") visual = child;
  }
  entry.visual = visual;
  if (getComputedStyle(visual).position === "static") {
    visual.style.position = "relative";
  }
  if (entry.opts.shimmer) {
    const ring = document.createElement("span");
    ring.className = "mag-ring";
    ring.setAttribute("aria-hidden", "true");
    visual.appendChild(ring);
    entry.ring = ring;
  }
  return el;
}

const clamp = (v: number, limit: number) => Math.max(-limit, Math.min(limit, v));

function updateEntry(entry: Entry, x: number, y: number) {
  const el = bindEl(entry);
  if (!el) return;
  const visual = entry.visual ?? el;

  // The measured rect includes our own translate — subtract it to get the
  // element's resting position, so the latch mapping has a stable reference
  const rect = visual.getBoundingClientRect();
  const left = rect.left - entry.tx;
  const top = rect.top - entry.ty;
  const { width, height } = rect;
  const inside = x >= left && x <= left + width && y >= top && y <= top + height;

  // `allowMove` is false under reduced motion: no spotlight chasing the pointer
  if (entry.opts.shimmer && allowMove) {
    const dx = Math.max(left - x, 0, x - (left + width));
    const dy = Math.max(top - y, 0, y - (top + height));
    const distance = Math.hypot(dx, dy);
    const near = inside ? 1 : Math.max(0, 1 - distance / entry.opts.proximity);
    el.style.setProperty("--mag-near", near.toFixed(3));
    if (near > 0) {
      el.style.setProperty("--mag-mx", `${(x - left).toFixed(1)}px`);
      el.style.setProperty("--mag-my", `${(y - top).toFixed(1)}px`);
    }
  }

  if (inside !== entry.hovered) {
    entry.hovered = inside;
    el.classList.toggle("mag-hover", inside);
    if (visual !== el) visual.classList.toggle("mag-hover", inside);
    if (inside && entry.opts.glow !== "none") {
      magnetGlow.active = { el: visual, scale: GLOW_SCALE[entry.opts.glow] };
    } else if (!inside && magnetGlow.active?.el === visual) {
      magnetGlow.active = null;
    }
  }

  if (entry.opts.move && allowMove) {
    const targetTx = inside
      ? clamp(((x - (left + width / 2)) / (width / 2)) * entry.opts.strength, entry.opts.strength)
      : 0;
    const targetTy = inside
      ? clamp(((y - (top + height / 2)) / (height / 2)) * entry.opts.strength, entry.opts.strength)
      : 0;
    if (Math.abs(targetTx - entry.tx) > 0.1 || Math.abs(targetTy - entry.ty) > 0.1) {
      entry.tx = targetTx;
      entry.ty = targetTy;
      el.style.translate = `${targetTx.toFixed(1)}px ${targetTy.toFixed(1)}px`;
    }
  }
}

function register(wrapper: HTMLElement, opts: MagnetizeOptions): () => void {
  ensureStyles();
  ensureListeners();
  const entry: Entry = {
    wrapper,
    el: null,
    visual: null,
    ring: null,
    opts,
    hovered: false,
    tx: 0,
    ty: 0,
  };
  entries.add(entry);
  bindEl(entry);
  return () => {
    releaseEl(entry);
    entries.delete(entry);
  };
}

export function Magnetize({
  children,
  move = true,
  shimmer = false,
  fill = false,
  strength = 3,
  proximity = 120,
  glow = "narrow",
  disabled = false,
}: MagnetizeProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const wrapper = wrapperRef.current;
    if (disabled || !wrapper) return;
    // Mouse-driven effect only — never activate on touch platforms
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    allowMove = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    return register(wrapper, { move, shimmer, fill, strength, proximity, glow });
  }, [disabled, move, shimmer, fill, strength, proximity, glow]);

  return (
    <div ref={wrapperRef} className="mag-wrap" style={{ display: "contents" }}>
      {children}
    </div>
  );
}
