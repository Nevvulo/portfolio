// Respect existing opt-out mechanisms
const isOptedOut =
  typeof window !== "undefined" &&
  (window.location.search.includes("notrack") || localStorage.getItem("nevi_notrack") === "true");

/**
 * PostHog is loaded lazily once the browser is idle, so the SDK isn't part of
 * the bundle that runs before hydration on first load.
 */
function initPostHog() {
  const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
  if (!key) return;
  import("posthog-js").then(({ default: posthog }) => {
    posthog.init(key, {
      api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://us.i.posthog.com",
      defaults: "2026-01-30",
      capture_pageview: true,
      capture_pageleave: true,
    });
  });
}

if (typeof window !== "undefined" && !isOptedOut && process.env.NEXT_PUBLIC_POSTHOG_KEY) {
  if ("requestIdleCallback" in window) {
    window.requestIdleCallback(initPostHog, { timeout: 3000 });
  } else {
    setTimeout(initPostHog, 1);
  }
}
