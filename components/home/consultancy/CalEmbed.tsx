"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import styled, { keyframes } from "styled-components";

export type CalEmbedProps = {
  /** A Cal.com booking link, e.g. https://cal.com/nevulo/15min */
  url: string;
  /** Prefills the invitee fields when the visitor already sent the form */
  prefill?: { name?: string; email?: string; notes?: string };
  /** Fires once Cal.com reports the meeting as booked */
  onScheduled?: () => void;
};

/** Cal.com's loader for cal.com-hosted links */
const EMBED_SCRIPT = "https://app.cal.com/embed/embed.js";
const NAMESPACE = "nevulo-consult";
/** Show the "open in a new tab" fallback if the booker isn't up by then */
const SLOW_MS = 12_000;

type CalApi = ((...args: unknown[]) => void) & {
  q?: unknown[];
  ns?: Record<string, CalApi>;
  loaded?: boolean;
};

declare global {
  interface Window {
    Cal?: CalApi;
  }
}

/**
 * Cal.com's documented loader snippet, typed: it stubs `window.Cal`, queues
 * every call, and injects embed.js on first use. embed.js replays the queues
 * once it loads, so callers never wait on the script.
 */
function loadCal(): CalApi {
  if (window.Cal) return window.Cal;
  const cal = ((...args: unknown[]) => {
    if (!cal.loaded) {
      cal.ns = {};
      const script = document.createElement("script");
      script.src = EMBED_SCRIPT;
      script.async = true;
      document.head.appendChild(script);
      cal.loaded = true;
    }
    const [method, namespace] = args;
    if (method === "init" && typeof namespace === "string") {
      const api = ((...inner: unknown[]) => {
        api.q?.push(inner);
      }) as CalApi;
      api.q = [];
      const ns = cal.ns as Record<string, CalApi>;
      ns[namespace] = ns[namespace] || api;
      ns[namespace].q?.push(args);
      cal.q?.push(["initNamespace", namespace]);
      return;
    }
    cal.q?.push(args);
  }) as CalApi;
  cal.q = [];
  window.Cal = cal;
  return cal;
}

const readTheme = (): "dark" | "light" =>
  typeof document !== "undefined" && document.documentElement.dataset.theme === "light"
    ? "light"
    : "dark";

function useSiteTheme(): "dark" | "light" {
  const [theme, setTheme] = useState<"dark" | "light">(readTheme);
  useEffect(() => {
    const root = document.documentElement;
    const read = () => setTheme(readTheme());
    read();
    const observer = new MutationObserver(read);
    observer.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    return () => observer.disconnect();
  }, []);
  return theme;
}

/** "https://cal.com/nevulo/15min/embed?x" → { origin: "https://cal.com", link: "nevulo/15min" } */
function parseCalUrl(url: string): { origin: string; link: string; href: string } | null {
  try {
    const target = new URL(url.startsWith("//") ? `https:${url}` : url);
    const link = target.pathname.replace(/\/embed\/?$/, "").replace(/^\/+|\/+$/g, "");
    if (!link) return null;
    return { origin: target.origin, link, href: `${target.origin}/${link}` };
  } catch {
    return null;
  }
}

/**
 * Cal.com's booking widget via the official embed.js. A bare iframe of the
 * `/embed` page never shows: Cal.com keeps it hidden until the parent-side
 * script handshakes with it, so the script is required.
 */
export function CalEmbed({ url, prefill, onScheduled }: CalEmbedProps) {
  const theme = useSiteTheme();
  const target = useMemo(() => parseCalUrl(url), [url]);
  const hostRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [slow, setSlow] = useState(false);

  // Latest callback without re-registering Cal.com listeners
  const onScheduledRef = useRef(onScheduled);
  onScheduledRef.current = onScheduled;

  const name = prefill?.name;
  const email = prefill?.email;
  const notes = prefill?.notes?.slice(0, 900);

  useEffect(() => {
    const host = hostRef.current;
    if (!target || !host) return;

    setReady(false);
    setSlow(false);
    host.innerHTML = "";

    const Cal = loadCal();
    Cal("init", NAMESPACE, { origin: target.origin });
    const api = Cal.ns?.[NAMESPACE];
    if (!api) return;

    let alive = true;
    // Any sign of life from the booker means it is on screen
    const LIVE = new Set(["linkReady", "bookerReady", "bookerViewed", "availabilityLoaded"]);
    const onEvent = (event: Event) => {
      if (!alive) return;
      const type = (event as CustomEvent<{ type?: string }>).detail?.type ?? "";
      if (LIVE.has(type)) setReady(true);
      if (type === "linkFailed") setSlow(true);
      if (type === "bookingSuccessfulV2" || type === "bookingSuccessful") {
        onScheduledRef.current?.();
      }
    };

    api("inline", {
      elementOrSelector: host,
      calLink: target.link,
      config: {
        layout: "month_view",
        theme,
        ...(name ? { name } : {}),
        ...(email ? { email } : {}),
        ...(notes ? { notes } : {}),
      },
    });
    api("ui", { theme, layout: "month_view", hideEventTypeDetails: false });
    api("on", { action: "*", callback: onEvent });

    const timer = window.setTimeout(() => alive && setSlow(true), SLOW_MS);
    return () => {
      alive = false;
      window.clearTimeout(timer);
      // embed.js swaps the queued stub for a live instance once it loads
      window.Cal?.ns?.[NAMESPACE]?.("off", { action: "*", callback: onEvent });
      host.innerHTML = "";
    };
  }, [target, theme, name, email, notes]);

  if (!target) return null;

  return (
    <Frame data-ready={ready ? "" : undefined}>
      {!ready && (
        <Loading aria-hidden={!slow}>
          {slow ? (
            <LoadingNote>
              the calendar is taking a while.{" "}
              <a href={target.href} target="_blank" rel="noreferrer">
                open it in a new tab
              </a>
            </LoadingNote>
          ) : (
            <>
              <Bar />
              <Bar style={{ width: "62%" }} />
              <Bar style={{ width: "48%" }} />
              <LoadingNote>opening the calendar…</LoadingNote>
            </>
          )}
        </Loading>
      )}
      <Host ref={hostRef} />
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
`;

const Host = styled.div`
  width: 100%;
  opacity: 0;
  transition: opacity 500ms var(--ease-silk);

  ${Frame}[data-ready] & {
    opacity: 1;
  }

  iframe {
    display: block;
    width: 100%;
    border: 0;
  }
`;

const shimmer = keyframes`
  from { background-position: 200% 0; }
  to { background-position: -200% 0; }
`;

const Loading = styled.div`
  position: absolute;
  inset: 0;
  z-index: 1;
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

  a {
    color: inherit;
    text-decoration: underline;
  }
`;
