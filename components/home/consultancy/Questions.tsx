"use client";

import { type CSSProperties, useEffect, useRef, useState } from "react";
import styled from "styled-components";

/** A question counts as seen once it is this far above the viewport's bottom edge */
const REVEAL_MARGIN = "0px 0px -18% 0px";
/** Questions that arrive in the same scroll step still enter one after another */
const BATCH_STAGGER_MS = 220;

/**
 * The questions a prototype can't answer, entering one by one as they are
 * scrolled to: the first slides in from the left, the second pops up in the
 * middle, the third slides in from the right, each sharpening out of a blur.
 * They sit a scroll-step apart, so scrolling plays them in order; any that
 * land together (a fast flick, a tall screen) are staggered instead. Hidden
 * states only apply under html.reveal-ready, so without JS they simply show,
 * and under reduced motion they fade with no travel or blur.
 */
export function Questions({ questions }: { questions: readonly string[] }) {
  const listRef = useRef<HTMLUListElement>(null);
  const [shown, setShown] = useState<Record<number, number>>({});

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const items = Array.from(list.children);
    const observer = new IntersectionObserver(
      (entries) => {
        const arrived = entries
          .filter((entry) => entry.isIntersecting)
          .map((entry) => items.indexOf(entry.target))
          .sort((a, b) => a - b);
        if (arrived.length === 0) return;
        for (const entry of entries) {
          if (entry.isIntersecting) observer.unobserve(entry.target);
        }
        setShown((prev) => {
          const next = { ...prev };
          arrived.forEach((index, place) => {
            if (!(index in next)) next[index] = place * BATCH_STAGGER_MS;
          });
          return next;
        });
      },
      { rootMargin: REVEAL_MARGIN, threshold: 0.2 },
    );
    for (const item of items) observer.observe(item);
    return () => observer.disconnect();
  }, []);

  return (
    <List ref={listRef}>
      {questions.map((question, index) => (
        <Question
          key={question}
          data-from={FROM[index % FROM.length]}
          data-in={index in shown ? "" : undefined}
          style={{ "--q-delay": `${shown[index] ?? 0}ms` } as CSSProperties}
        >
          {question}
        </Question>
      ))}
    </List>
  );
}

/** Where each question sits and enters from, in order */
const FROM = ["left", "centre", "right"] as const;

const List = styled.ul`
  display: flex;
  flex-direction: column;
  /* a scroll-step apart, so each gets its own moment */
  gap: clamp(40px, 11vh, 120px);
  margin: 0;
  padding: 0;
  list-style: none;
`;

const Question = styled.li`
  margin: 0;
  max-width: 20ch;
  font-family: var(--font-serif-display);
  font-style: italic;
  font-variation-settings: var(--fr-display);
  font-size: clamp(30px, 3vw + 12px, 64px);
  font-weight: 340;
  letter-spacing: -0.035em;
  line-height: 1.06;
  color: var(--ink-muted);
  text-wrap: balance;
  transition:
    opacity 900ms var(--ease-silk) var(--q-delay, 0ms),
    translate 1100ms var(--ease-silk) var(--q-delay, 0ms),
    scale 900ms var(--ease-petal) var(--q-delay, 0ms),
    filter 900ms var(--ease-silk) var(--q-delay, 0ms);

  &[data-from="left"] {
    align-self: flex-start;
    text-align: left;
  }

  &[data-from="centre"] {
    align-self: center;
    text-align: center;
  }

  &[data-from="right"] {
    align-self: flex-end;
    max-width: 22ch;
    text-align: right;
  }

  /* waiting off to its side, soft and out of focus */
  html.reveal-ready &:not([data-in]) {
    opacity: 0;
    filter: blur(14px);
  }

  html.reveal-ready &[data-from="left"]:not([data-in]) {
    translate: -72px 0;
  }

  html.reveal-ready &[data-from="centre"]:not([data-in]) {
    translate: 0 18px;
    scale: 0.82;
  }

  html.reveal-ready &[data-from="right"]:not([data-in]) {
    translate: 72px 0;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: opacity 300ms linear;

    html.reveal-ready &:not([data-in]) {
      translate: none !important;
      scale: none !important;
      filter: none;
    }
  }
`;
