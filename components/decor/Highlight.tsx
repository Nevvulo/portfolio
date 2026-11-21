"use client";

import type { ReactNode } from "react";
import { useReveal } from "@/components/motion/reveal";

/**
 * Highlighter swipe behind a short phrase (spec §7.9; /info only, one per
 * page). The `::before` swipe (var(--highlight), skewed and tilted) sweeps in
 * from the left over 700ms silk, 300ms after its paragraph reveals. The rules
 * live in styles/motion.css; it rests fully drawn without JS.
 */
export function Highlight({ children }: { children: ReactNode }) {
  const ref = useReveal<HTMLSpanElement>();
  return (
    <span ref={ref} data-highlight="">
      {children}
    </span>
  );
}
