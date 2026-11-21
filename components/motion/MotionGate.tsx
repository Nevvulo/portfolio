"use client";

import { MotionConfig, MotionGlobalConfig } from "framer-motion";
import { type ReactNode, useEffect } from "react";

const REDUCED = "(prefers-reduced-motion: reduce)";

/**
 * The site's framer-motion policy, mounted once per router (app/providers.tsx
 * and pages/_app.tsx). With `prefers-reduced-motion: reduce` every framer
 * animation is skipped outright (elements jump to their final state), not just
 * softened to a fade: `reducedMotion="user"` alone still runs opacity
 * transitions. CSS animation is switched off by the rule at the end of
 * styles/motion.css, and reveal-on-scroll never arms (lib/theme-boot.ts).
 */
export function MotionGate({ children }: { children: ReactNode }) {
  useEffect(() => {
    const query = window.matchMedia(REDUCED);
    const apply = () => {
      MotionGlobalConfig.skipAnimations = query.matches;
    };
    apply();
    query.addEventListener("change", apply);
    return () => query.removeEventListener("change", apply);
  }, []);

  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
