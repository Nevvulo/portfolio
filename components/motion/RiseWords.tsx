"use client";

import { type CSSProperties, Fragment, type ReactNode } from "react";
import { DUR, STAGGER } from "@/constants/motion";
import { prefersReducedMotion, REDUCED_REVEAL_MS, useReveal, withSlack } from "./reveal";

export type RiseWordsProps = {
  as?: "h1" | "h2" | "p";
  /** Plain heading text, split on whitespace */
  text?: string;
  /** Pre-split words (rich content); `label` is then required */
  words?: ReactNode[];
  /** Accessible name; defaults to `text` */
  label?: string;
  /** ms */
  delay?: number;
  immediate?: boolean;
  className?: string;
};

/**
 * Per-word rise for H1s (one per page, spec §5.2): each word goes
 * `translate 0 0.4em`, opacity 0, blur(6px) → rest over 1100ms silk, 45ms
 * apart. Words are aria-hidden spans; the heading carries the full text as
 * its accessible name. Styling of the heading itself is the caller's.
 */
export function RiseWords({
  as: Tag = "h1",
  text,
  words,
  label,
  delay = 0,
  immediate = false,
  className,
}: RiseWordsProps) {
  const items: ReactNode[] = words ?? (text ? text.trim().split(/\s+/) : []);
  const accessibleName = label ?? text;

  if (process.env.NODE_ENV !== "production" && words && !label) {
    console.warn("RiseWords: `label` is required when passing `words`.");
  }

  const ref = useReveal<HTMLHeadingElement & HTMLParagraphElement>({
    immediate,
    onReveal: () =>
      withSlack(
        delay +
          (prefersReducedMotion()
            ? REDUCED_REVEAL_MS
            : DUR.title + Math.max(0, items.length - 1) * STAGGER.tight),
      ),
  });

  return (
    <Tag
      ref={ref}
      className={className}
      data-rise=""
      aria-label={accessibleName}
      style={{ "--rdel": `${delay}ms` } as CSSProperties}
    >
      {items.map((word, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: words are positional and never reorder
        <Fragment key={i}>
          {i > 0 && " "}
          <span data-rise-word="" aria-hidden="true" style={{ "--wi": i } as CSSProperties}>
            {word}
          </span>
        </Fragment>
      ))}
    </Tag>
  );
}
