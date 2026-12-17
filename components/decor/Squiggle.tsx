"use client";

import type { ReactNode } from "react";
import styled from "styled-components";
import { DrawOnPath } from "@/components/motion/DrawOn";

/**
 * Hand-drawn underline for one word of a section title (structure B, spec
 * §7.4). At most one per page. Draws on (800ms silk, 300ms after its heading
 * reveals); fully drawn without JS or under reduced motion.
 */
export function Squiggle({ children }: { children: ReactNode }) {
  return (
    <Word>
      {children}
      <Line aria-hidden="true" focusable="false" viewBox="0 0 240 14" preserveAspectRatio="none">
        <DrawOnPath
          d="M3 9 C28 3,52 13,78 7 S128 2,156 8 S210 12,237 5"
          delay={300}
          duration={800}
          fill="none"
          stroke="currentColor"
          strokeWidth={2.5}
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
      </Line>
    </Word>
  );
}

const Word = styled.span`
  position: relative;
  display: inline-block;
  white-space: nowrap;
`;

const Line = styled.svg`
  position: absolute;
  left: 0;
  bottom: -0.14em;
  display: block;
  width: 100%;
  max-width: none;
  height: 0.22em;
  overflow: visible;
  color: var(--rose-fill);
  pointer-events: none;
`;
