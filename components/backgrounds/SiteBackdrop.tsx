"use client";

import dynamic from "next/dynamic";
import { Component, type ReactNode, useEffect, useRef } from "react";
import styled from "styled-components";
import { GrainOverlay } from "@/components/backgrounds/GrainOverlay";
import { veilStore } from "@/lib/veil-store";

const NoVeil = () => null;

// A chunk that fails to load (a network blip on mobile) resolves to nothing
// instead of rejecting: next/dynamic is React.lazy underneath, and a rejection
// would throw during render
const LavaVeil = dynamic(
  () =>
    import("@/components/backgrounds/LavaVeil").catch((error: unknown) => {
      console.warn("LavaVeil: failed to load, keeping the CSS fallback", error);
      return { default: NoVeil };
    }),
  { ssr: false },
);

/**
 * The veil is decoration. Anything it throws (render, WebGL start-up in its
 * effect) stops here rather than at the app's root ErrorBoundary, which would
 * swap the whole site for its error screen; the CSS fallback stays visible.
 */
class VeilBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override componentDidCatch(error: unknown) {
    console.warn("LavaVeil: crashed, keeping the CSS fallback", error);
  }

  override render() {
    return this.state.failed ? null : this.props.children;
  }
}

/**
 * The one page background, mounted once by the root providers — outside the
 * intro's ZoomStage and #scroll-container, so it never zooms or scrolls.
 *
 * Layers, in paint order: a CSS approximation of the lava (`--veil-fallback`,
 * first paint and no-WebGL), the LavaVeil canvas once its first frame is
 * drawn, then the grain. Pages never paint an opaque background over it.
 */
export function SiteBackdrop() {
  const fallbackRef = useRef<HTMLDivElement>(null);

  // The fallback follows the veil's bloom too (opacity only), so the intro reads
  // the same before the canvas is ready and on devices without WebGL
  useEffect(() => {
    const fallback = fallbackRef.current;
    if (!fallback) return;
    let raf = 0;
    let shown = "";
    const paint = () => {
      raf = 0;
      const { value } = veilStore.getBloom();
      const next = value < 1 ? String(Math.max(0, value)) : "";
      if (next !== shown) {
        shown = next;
        if (next) fallback.style.opacity = next;
        else fallback.style.removeProperty("opacity");
      }
      if (value < 1) raf = requestAnimationFrame(paint);
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(paint);
    };
    paint();
    const unsubscribe = veilStore.subscribe(schedule);
    return () => {
      unsubscribe();
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <Backdrop aria-hidden="true">
      <Fallback ref={fallbackRef} className="veil-fallback" />
      <VeilBoundary>
        <LavaVeil />
      </VeilBoundary>
      <GrainOverlay />
    </Backdrop>
  );
}

const Backdrop = styled.div`
  position: fixed;
  inset: 0;
  width: 100vw;
  height: 100vh;
  height: 100lvh;
  z-index: -1;
  pointer-events: none;
  contain: strict;
`;

const Fallback = styled.div`
  position: absolute;
  inset: 0;
  background: var(--veil-fallback);

  /* Intro visits start flat on --bg (matching the intro plate) until the bloom */
  html.intro-pending & {
    opacity: 0;
  }
`;
