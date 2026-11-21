"use client";

import { useEffect, useMemo, useState } from "react";
import styled, { keyframes } from "styled-components";

export type CalendlyEmbedProps = {
  /** A Calendly scheduling link, e.g. https://calendly.com/nevulo/intro-call */
  url: string;
  /** Prefills the invitee fields when the visitor already sent the form */
  prefill?: { name?: string; email?: string; notes?: string };
  /** Fires once Calendly reports the meeting as booked */
  onScheduled?: () => void;
};

/** Calendly's embed colours (hex without #) per site theme */
const THEME_COLORS = {
  dark: { background: "24142a", text: "fbf3f6", primary: "f5a3c7" },
  light: { background: "fffaf8", text: "2a1630", primary: "a82a62" },
} as const;

const DEFAULT_HEIGHT = 720;

const isCalendlyEvent = (event: MessageEvent) =>
  event.origin === "https://calendly.com" &&
  typeof event.data?.event === "string" &&
  event.data.event.startsWith("calendly.");

function useSiteTheme(): "dark" | "light" {
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  useEffect(() => {
    const root = document.documentElement;
    const read = () => setTheme(root.dataset.theme === "light" ? "light" : "dark");
    read();
    const observer = new MutationObserver(read);
    observer.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    return () => observer.disconnect();
  }, []);
  return theme;
}

/**
 * Calendly's inline widget, rendered as the iframe its widget.js would build
 * (no third-party script on the homepage). Calendly posts `calendly.*`
 * messages to the parent: `page_height` sizes the frame to its content and
 * `event_scheduled` reports the booking.
 */
export function CalendlyEmbed({ url, prefill, onScheduled }: CalendlyEmbedProps) {
  const theme = useSiteTheme();
  const [loaded, setLoaded] = useState(false);
  const [height, setHeight] = useState(DEFAULT_HEIGHT);
  const [host, setHost] = useState<string | null>(null);

  useEffect(() => setHost(window.location.host), []);

  const src = useMemo(() => {
    if (!host) return null;
    try {
      const target = new URL(url);
      const colors = THEME_COLORS[theme];
      target.searchParams.set("embed_domain", host);
      target.searchParams.set("embed_type", "Inline");
      target.searchParams.set("hide_gdpr_banner", "1");
      target.searchParams.set("background_color", colors.background);
      target.searchParams.set("text_color", colors.text);
      target.searchParams.set("primary_color", colors.primary);
      if (prefill?.name) target.searchParams.set("name", prefill.name);
      if (prefill?.email) target.searchParams.set("email", prefill.email);
      if (prefill?.notes) target.searchParams.set("a1", prefill.notes.slice(0, 900));
      return target.toString();
    } catch {
      return null;
    }
  }, [url, host, theme, prefill?.name, prefill?.email, prefill?.notes]);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (!isCalendlyEvent(event)) return;
      const { event: name, payload } = event.data as {
        event: string;
        payload?: { height?: string };
      };
      if (name === "calendly.page_height" && payload?.height) {
        const next = Number.parseInt(payload.height, 10);
        if (Number.isFinite(next) && next > 300) setHeight(next);
      }
      if (name === "calendly.event_scheduled") onScheduled?.();
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [onScheduled]);

  // A theme or prefill change reloads the frame
  // biome-ignore lint/correctness/useExhaustiveDependencies: src is the trigger
  useEffect(() => setLoaded(false), [src]);

  return (
    <Frame style={{ height }}>
      {!loaded && (
        <Loading aria-hidden="true">
          <Bar />
          <Bar style={{ width: "62%" }} />
          <Bar style={{ width: "48%" }} />
          <LoadingNote>opening the calendar…</LoadingNote>
        </Loading>
      )}
      {src && (
        <iframe
          key={src}
          src={src}
          title="Book a meeting with Blake"
          loading="lazy"
          onLoad={() => setLoaded(true)}
          data-loaded={loaded ? "" : undefined}
        />
      )}
    </Frame>
  );
}

const Frame = styled.div`
  position: relative;
  width: 100%;
  min-height: 520px;
  border-radius: var(--r-xl);
  overflow: hidden;
  background: var(--surface);
  border: 1px solid var(--surface-border);
  box-shadow: var(--surface-shadow);
  transition: height 400ms var(--ease-silk);

  iframe {
    display: block;
    width: 100%;
    height: 100%;
    border: 0;
    opacity: 0;
    transition: opacity 500ms var(--ease-silk);
  }

  iframe[data-loaded] {
    opacity: 1;
  }
`;

const shimmer = keyframes`
  from { background-position: 200% 0; }
  to { background-position: -200% 0; }
`;

const Loading = styled.div`
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: clamp(24px, 4vw, 40px);
`;

const Bar = styled.div`
  width: 80%;
  height: 14px;
  border-radius: 7px;
  background: linear-gradient(
    90deg,
    var(--ghost-fill) 0%,
    color-mix(in srgb, var(--rose) 18%, transparent) 50%,
    var(--ghost-fill) 100%
  );
  background-size: 200% 100%;
  animation: ${shimmer} 1.6s linear infinite;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

const LoadingNote = styled.p`
  margin: 8px 0 0;
  font-family: var(--font-hand);
  font-variation-settings: var(--hand-axes);
  font-size: 16px;
  color: var(--rose);
`;
