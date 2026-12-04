"use client";

import { useEffect, useMemo, useState } from "react";
import styled, { keyframes } from "styled-components";

export type CalEmbedProps = {
  /** A Cal.com booking link, e.g. https://cal.com/nevulo/15min */
  url: string;
  /** Prefills the invitee fields when the visitor already sent the form */
  prefill?: { name?: string; email?: string; notes?: string };
  /** Fires once Cal.com reports the meeting as booked */
  onScheduled?: () => void;
};

const DEFAULT_HEIGHT = 720;

/** Cal.com posts `{ originator: "CAL", type, data }` messages from its iframe */
type CalMessage = {
  originator?: string;
  type?: string;
  data?: { iframeHeight?: number | string };
};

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
 * Cal.com's booking widget, rendered as a plain iframe (no third-party script
 * on the homepage). The `/embed` path puts Cal.com into embed mode; it posts
 * `__dimensionChanged` messages to size the frame and `bookingSuccessfulV2`
 * when the meeting is booked.
 */
export function CalEmbed({ url, prefill, onScheduled }: CalEmbedProps) {
  const theme = useSiteTheme();
  const [loaded, setLoaded] = useState(false);
  const [height, setHeight] = useState(DEFAULT_HEIGHT);

  const src = useMemo(() => {
    try {
      // Tolerate protocol-relative links like //cal.com/nevulo/intro-call
      const target = new URL(url.startsWith("//") ? `https:${url}` : url);
      target.pathname = target.pathname.replace(/\/+$/, "");
      if (!target.pathname.endsWith("/embed")) target.pathname += "/embed";
      target.searchParams.set("embed", "");
      target.searchParams.set("embedType", "inline");
      target.searchParams.set("theme", theme);
      if (prefill?.name) target.searchParams.set("name", prefill.name);
      if (prefill?.email) target.searchParams.set("email", prefill.email);
      if (prefill?.notes) target.searchParams.set("notes", prefill.notes.slice(0, 900));
      return target.toString();
    } catch {
      return null;
    }
  }, [url, theme, prefill?.name, prefill?.email, prefill?.notes]);

  useEffect(() => {
    if (!src) return;
    const origin = new URL(src).origin;
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== origin) return;
      const message = event.data as CalMessage | undefined;
      if (message?.originator !== "CAL") return;
      const raw = message.data?.iframeHeight;
      const next = typeof raw === "number" ? raw : Number.parseInt(String(raw), 10);
      if (message.type === "__dimensionChanged" && Number.isFinite(next) && next > 300) {
        setHeight(next);
      }
      if (message.type === "bookingSuccessfulV2" || message.type === "bookingSuccessful") {
        onScheduled?.();
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [src, onScheduled]);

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
