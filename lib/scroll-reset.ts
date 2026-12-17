/**
 * Inline <head> script that stops the browser restoring the previous scroll
 * position when an App Router page is reloaded, so every load starts at the top.
 *
 * - Chrome reads a history entry's scrollRestoration mode when the navigation
 *   commits, before any script on the new page runs, so the mode is set to
 *   "manual" on the way out (pagehide).
 * - It's flipped back to "auto" once the page has loaded, because the App
 *   Router relies on native restoration for same-document back/forward and
 *   entries pushed later inherit the current mode. Flipping any earlier (e.g.
 *   on pageshow) lets Chrome apply its pending restore after all.
 * - A bfcache restore never fires `load`, so it's handled via pageshow.
 *
 * The Pages Router doesn't need this: experimental.scrollRestoration already
 * keeps its entries on "manual" and restores client navigations itself.
 * Fragment (#hash) scrolling is unaffected by "manual".
 */
export const SCROLL_RESET_SCRIPT = `(function(){if(!("scrollRestoration" in history))return;function a(){history.scrollRestoration="auto"}addEventListener("pagehide",function(){history.scrollRestoration="manual"});addEventListener("load",function(){setTimeout(a,0)});addEventListener("pageshow",function(e){if(e.persisted)a()})})();`;
