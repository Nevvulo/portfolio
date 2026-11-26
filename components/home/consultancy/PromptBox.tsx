"use client";

import { ArrowUp, Plus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import styled, { keyframes } from "styled-components";
import { Sparkle } from "@/components/decor/Sparkle";

/** A run of the prompt; `bold` runs are typed in bold, like **markdown** */
export type PromptRun = { text: string; bold?: boolean };

/** ms per keystroke (plus a little jitter), and the pause before the first */
const KEY_MS = 46;
const KEY_JITTER_MS = 40;
const START_DELAY_MS = 500;
/** A longer beat after punctuation, as if thinking of the next clause */
const PAUSE_AFTER = /[,!?]/;
const PAUSE_MS = 260;

/**
 * A little AI chat composer that types its prompt out by itself the first
 * time it scrolls into view, then lights its send button. Purely a prop for
 * the consultancy story: nothing is sent anywhere, and it is one image to a
 * screen reader. Under reduced motion the prompt is simply there.
 */
export function PromptBox({ prompt }: { prompt: readonly PromptRun[] }) {
  const full = prompt.map((run) => run.text).join("");
  const [typed, setTyped] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setTyped(full.length);
      return;
    }
    let timer = 0;
    let count = 0;
    const type = () => {
      count += 1;
      setTyped(count);
      if (count >= full.length) return;
      const pause = PAUSE_AFTER.test(full.charAt(count - 1)) ? PAUSE_MS : 0;
      timer = window.setTimeout(type, KEY_MS + Math.random() * KEY_JITTER_MS + pause);
    };
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        timer = window.setTimeout(type, START_DELAY_MS);
      },
      { threshold: 0.6 },
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      window.clearTimeout(timer);
    };
  }, [full]);

  const done = typed >= full.length;
  // Slice each run to what has been typed so far
  let budget = typed;
  const runs = prompt.map((run) => {
    const shown = run.text.slice(0, Math.max(0, budget));
    budget -= run.text.length;
    return { ...run, shown };
  });

  return (
    <Box ref={rootRef} role="img" aria-label={`A chat prompt that reads: ${full}`}>
      <Field aria-hidden="true">
        {runs.map((run) =>
          run.bold ? (
            <strong key={run.text}>{run.shown}</strong>
          ) : (
            <span key={run.text}>{run.shown}</span>
          ),
        )}
        <Caret data-done={done ? "" : undefined} />
      </Field>
      <Bar aria-hidden="true">
        <Tool>
          <Plus size={16} strokeWidth={2} />
        </Tool>
        <Model>
          <Sparkle size={10} tone="rose" />
          smartest model
        </Model>
        <Send data-ready={done ? "" : undefined}>
          <ArrowUp size={17} strokeWidth={2.4} />
        </Send>
      </Bar>
    </Box>
  );
}

const Box = styled.div`
  display: flex;
  flex-direction: column;
  gap: 14px;
  /* a fixed width, not min(100%, …): inside a shrink-to-fit parent a
     percentage follows the text, and the box grew as the prompt typed */
  width: 520px;
  max-width: 100%;
  padding: 22px 18px 14px 24px;
  border-radius: 28px;
  text-align: left;
  background: var(--surface);
  border: 1px solid var(--surface-border);
  box-shadow:
    var(--surface-shadow),
    0 30px 70px -40px var(--glow-lilac);
  rotate: 1.2deg;
`;

const Field = styled.p`
  margin: 0;
  /* room for two lines, so the box never grows as the prompt wraps */
  min-height: 3.1em;
  font-family: var(--font-sans);
  font-size: clamp(17px, 0.6vw + 14.5px, 22px);
  line-height: 1.55;
  color: var(--ink);

  strong {
    font-weight: 700;
  }
`;

const blink = keyframes`
  0%, 55% { opacity: 1; }
  56%, 100% { opacity: 0; }
`;

const Caret = styled.span`
  display: inline-block;
  width: 2px;
  height: 1.1em;
  margin-left: 2px;
  vertical-align: -0.18em;
  border-radius: 1px;
  background: var(--rose);

  &[data-done] {
    animation: ${blink} 1.1s steps(1) infinite;
  }

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

const Bar = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
`;

const Tool = styled.span`
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  border-radius: 50%;
  color: var(--ink-faint);
  box-shadow: inset 0 0 0 1px var(--hairline-strong);
`;

const Model = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-right: auto;
  padding: 0 10px;
  height: 30px;
  border-radius: var(--r-pill);
  font-family: var(--font-sans);
  font-size: 12.5px;
  font-weight: 500;
  color: var(--ink-faint);
`;

const ready = keyframes`
  0% { scale: 1; }
  45% { scale: 1.14; }
  100% { scale: 1; }
`;

const Send = styled.span`
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  color: var(--ink-faint);
  background: color-mix(in srgb, var(--ink) 8%, transparent);
  transition:
    background var(--dur-hover) var(--ease-silk),
    color var(--dur-hover) var(--ease-silk);

  &[data-ready] {
    color: var(--on-candy, #2a0f24);
    background: var(--grad-candy);
    animation: ${ready} 520ms var(--ease-petal) 120ms;
  }

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;
