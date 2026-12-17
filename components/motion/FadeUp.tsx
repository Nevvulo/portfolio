"use client";

import {
  Children,
  type ComponentPropsWithoutRef,
  type CSSProperties,
  type ElementType,
  type ReactNode,
  type RefCallback,
} from "react";
import { STAGGER } from "@/constants/motion";
import {
  addStickyClass,
  DONE_CLASS,
  doneAfterFor,
  revealDuration,
  useReveal,
  withSlack,
} from "./reveal";

/**
 * FadeUp / FadeUpGroup (spec §5.2): CSS reveals driven by one shared
 * IntersectionObserver — no framer. Reveals animate the individual `translate`,
 * `scale` and `rotate` properties (plus opacity and filter), never `transform`,
 * so a component's own hover transforms compose with them. The rules live in
 * styles/motion.css.
 */

export type RevealVariant = "soft" | "bloom" | "lift";

export type FadeUpProps<T extends ElementType = "div"> = {
  as?: T;
  variant?: RevealVariant;
  size?: "sm" | "md";
  /** ms */
  delay?: number;
  /** default true; false for anything with its own filter */
  blur?: boolean;
  /** play on mount after 2 rAFs */
  immediate?: boolean;
} & Omit<ComponentPropsWithoutRef<T>, "as">;

type LooseProps = {
  as?: ElementType;
  style?: CSSProperties;
  children?: ReactNode;
  [key: string]: unknown;
};

const rdel = (ms: number) => ({ "--rdel": `${ms}ms` }) as CSSProperties;

export function FadeUp<T extends ElementType = "div">(props: FadeUpProps<T>) {
  const {
    as,
    variant = "soft",
    size = "md",
    delay = 0,
    blur = true,
    immediate = false,
    style,
    ...rest
  } = props as FadeUpProps<"div"> & LooseProps;
  const Tag: ElementType = as ?? "div";

  const ref = useReveal<HTMLElement>({
    immediate,
    onReveal: (el) => doneAfterFor(el, delay),
  });

  return (
    <Tag
      ref={ref}
      data-reveal=""
      data-reveal-variant={variant}
      data-reveal-size={size}
      data-reveal-blur={blur ? "true" : "false"}
      style={{ ...style, ...rdel(delay) }}
      {...rest}
    />
  );
}

export type FadeUpGroupProps<T extends ElementType = "div"> = {
  as?: T;
  /** ms per step; 70 (50 for `diagonal`) */
  stagger?: number;
  /** ms added to every child */
  baseDelay?: number;
  pattern?: "dom" | "diagonal" | "order";
  /** `diagonal` only: a fixed column count, or "auto" to read the layout */
  columns?: number | "auto";
  /** `order` only: child indices in the order they should play */
  order?: readonly number[];
  /** steps are capped here, so later children share the last step (8) */
  maxSteps?: number;
  variant?: RevealVariant;
  size?: "sm" | "md";
  /** default true, or false for groups of more than 6 children */
  blur?: boolean;
  immediate?: boolean;
} & Omit<ComponentPropsWithoutRef<T>, "as">;

/** Groups larger than this skip blur by default (no more than 8 blurs at once) */
const BLUR_GROUP_LIMIT = 6;
/** px tolerance when clustering children into rows/columns by position */
const CLUSTER_TOLERANCE = 6;

/**
 * `FadeUpGroup` observes itself, then writes `--rdel` on each direct child and
 * adds `.is-in` to the group. Direct children (no fragments) are the animated
 * items; a Magnetize wrapper (display: contents) counts as its child.
 */
export function FadeUpGroup<T extends ElementType = "div">(props: FadeUpGroupProps<T>) {
  const {
    as,
    stagger,
    baseDelay = 0,
    pattern = "dom",
    columns = "auto",
    order,
    maxSteps = STAGGER.maxSteps,
    variant = "soft",
    size = "md",
    blur,
    immediate = false,
    children,
    ...rest
  } = props as FadeUpGroupProps<"div"> & LooseProps;
  const Tag: ElementType = as ?? "div";
  const blurOn = blur ?? Children.toArray(children).length <= BLUR_GROUP_LIMIT;
  const step = stagger ?? (pattern === "diagonal" ? STAGGER.grid : STAGGER.block);

  const ref = useReveal<HTMLElement>({
    immediate,
    onReveal: (group) => {
      const items = Array.from(group.children) as HTMLElement[];
      const steps = stepsFor(group as HTMLElement, items, pattern, columns, order);
      const duration = revealDuration(variant, size);
      let last = 0;
      items.forEach((item, i) => {
        const delay = baseDelay + Math.min(steps[i] ?? i, maxSteps) * step;
        item.style.setProperty("--rdel", `${delay}ms`);
        last = Math.max(last, delay);
        window.setTimeout(() => addStickyClass(item, DONE_CLASS), withSlack(delay + duration));
      });
      // the group-level hand-back also covers any child whose class was lost
      return withSlack(last + duration);
    },
  });

  return (
    <Tag
      ref={ref}
      data-reveal-group=""
      data-reveal-variant={variant}
      data-reveal-size={size}
      data-reveal-blur={blurOn ? "true" : "false"}
      {...rest}
    >
      {children}
    </Tag>
  );
}

/**
 * Escape hatch: reveal any element with the shared observer. It gets `.is-in`
 * when it scrolls in (or on mount with `immediate`), and `.reveal-done` once a
 * default-length reveal has finished. The caller supplies the CSS.
 */
export function useRevealRef<T extends Element>(opts?: { immediate?: boolean }): RefCallback<T> {
  return useReveal<T>({
    immediate: opts?.immediate,
    onReveal: (el) => {
      const inline = el instanceof HTMLElement ? el.style.getPropertyValue("--rdel") : "";
      return doneAfterFor(el, Number.parseFloat(inline) || 0);
    },
  });
}

// ---------------------------------------------------------------------------
// Group step patterns
// ---------------------------------------------------------------------------

function stepsFor(
  group: HTMLElement,
  items: HTMLElement[],
  pattern: "dom" | "diagonal" | "order",
  columns: number | "auto",
  order: readonly number[] | undefined,
): number[] {
  if (pattern === "order" && order && order.length > 0) {
    return items.map((_, i) => {
      const lap = Math.floor(i / order.length);
      const index = order.indexOf(i % order.length);
      return (index === -1 ? i % order.length : index) + lap * order.length;
    });
  }
  if (pattern === "diagonal") {
    if (typeof columns === "number" && columns > 0) {
      return items.map((_, i) => Math.floor(i / columns) + (i % columns));
    }
    return diagonalFromLayout(group, items);
  }
  return items.map((_, i) => i);
}

/** The box that actually renders for a child (Magnetize wrappers are display: contents) */
function boxOf(item: HTMLElement): DOMRect {
  const rect = item.getBoundingClientRect();
  if (rect.width === 0 && rect.height === 0 && item.firstElementChild) {
    return item.firstElementChild.getBoundingClientRect();
  }
  return rect;
}

/** Sorted cluster anchors for a list of coordinates */
function clusters(values: number[]): number[] {
  const sorted = [...values].sort((a, b) => a - b);
  const anchors: number[] = [];
  for (const v of sorted) {
    const lastAnchor = anchors[anchors.length - 1];
    if (lastAnchor === undefined || v - lastAnchor > CLUSTER_TOLERANCE) anchors.push(v);
  }
  return anchors;
}

function nearestIndex(anchors: number[], value: number): number {
  let best = 0;
  let bestDistance = Number.POSITIVE_INFINITY;
  anchors.forEach((anchor, i) => {
    const distance = Math.abs(anchor - value);
    if (distance < bestDistance) {
      best = i;
      bestDistance = distance;
    }
  });
  return best;
}

/**
 * Column starts (viewport x) from the group's computed `grid-template-columns`,
 * or null when the group is not a grid.
 */
function gridColumnStarts(group: HTMLElement): number[] | null {
  const cs = getComputedStyle(group);
  if (!cs.display.includes("grid")) return null;
  const tracks = cs.gridTemplateColumns
    .split(/\s+/)
    .map((token) => Number.parseFloat(token))
    .filter((n) => Number.isFinite(n));
  if (tracks.length === 0) return null;
  const gap = Number.parseFloat(cs.columnGap) || 0;
  let x =
    group.getBoundingClientRect().left +
    (Number.parseFloat(cs.borderLeftWidth) || 0) +
    (Number.parseFloat(cs.paddingLeft) || 0);
  return tracks.map((track) => {
    const start = x;
    x += track + gap;
    return start;
  });
}

/** (row + col) per child, with columns read from the live layout */
function diagonalFromLayout(group: HTMLElement, items: HTMLElement[]): number[] {
  const rects = items.map(boxOf);
  const columnStarts = gridColumnStarts(group) ?? clusters(rects.map((r) => r.left));
  const rowStarts = clusters(rects.map((r) => r.top));
  return rects.map((r) => nearestIndex(columnStarts, r.left) + nearestIndex(rowStarts, r.top));
}
