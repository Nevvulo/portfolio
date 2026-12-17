/**
 * Shared <head> boot for app/layout.tsx and pages/_document.tsx: the pre-paint
 * theme/reveal/intro script, its <noscript> fallback and the font request.
 *
 * `THEME_BOOT_SCRIPT` is inlined as the FIRST child of <head>, so it runs
 * before first paint and sets:
 *  - `data-theme` + `color-scheme` on <html> (explicit override, else the OS),
 *    which keys every token in styles/tokens.css
 *  - `reveal-ready`, which arms the FadeUp hidden state (no JS = all visible;
 *    never set under prefers-reduced-motion, so nothing waits to be revealed)
 *  - `data-auth="in"` when this browser is probably signed in (the hint cookie
 *    set at sign-in, or the cached user), which hides `[data-signed-out-only]`
 *    so a returning member never sees the public homepage flash first
 *  - `intro-pending` / `intro-soft` on "/" only, when motion is allowed and
 *    the visit isn't a signed-in one
 * A failsafe drops those classes after 4s unless the FadeUp module
 * (`window.__nevReveal`) or HomePage (`window.__nevIntro`) has taken over.
 */

// false = the full intro once per browser session, the short one after that.
// Add `?intro` to the URL to force the full intro; set true only while
// reviewing the animation (it then replays on every refresh).
export const INTRO_ALWAYS_REPLAY = false;

/** localStorage key for an explicit light/dark choice (absent = follow the OS) */
export const THEME_OVERRIDE_KEY = "theme-override";
/** Non-httpOnly cookie set on sign-in (app/callback) and cleared on sign-out: "probably signed in" */
export const AUTH_HINT_COOKIE = "nev-signed-in";
/** localStorage key holding the last known AuthUser, for an instant first render */
export const AUTH_CACHE_KEY = "nev-auth-user";

/** sessionStorage key set once the full homepage intro has played */
export const INTRO_SESSION_KEY = "nevulo-intro";
/** `?intro` in the URL forces the full intro even when the session has seen it */
export const INTRO_REPLAY_PARAM = /[?&]intro\b/;
/** classes are dropped after this long if nothing claims them */
export const BOOT_FAILSAFE_MS = 4000;

export const THEME_BOOT_SCRIPT = `(function(){try{
var d=document.documentElement,w=window,mm=function(q){return !!(w.matchMedia&&w.matchMedia(q).matches)};
var o=null;try{o=localStorage.getItem(${JSON.stringify(THEME_OVERRIDE_KEY)})}catch(e){}
var t=o==="light"||o==="dark"?o:(mm("(prefers-color-scheme: light)")?"light":"dark");
d.dataset.theme=t;d.style.colorScheme=t;
var rm=mm("(prefers-reduced-motion: reduce)");
if(!rm)d.classList.add("reveal-ready");
var a=false;try{a=/(?:^|; )${AUTH_HINT_COOKIE}=1(?:;|$)/.test(document.cookie)||!!localStorage.getItem(${JSON.stringify(AUTH_CACHE_KEY)})}catch(e){}
if(a)d.dataset.auth="in";
if(location.pathname==="/"&&!rm&&!a){
var seen=false;
if(!${JSON.stringify(INTRO_ALWAYS_REPLAY)}){try{seen=sessionStorage.getItem(${JSON.stringify(INTRO_SESSION_KEY)})==="1"&&!${INTRO_REPLAY_PARAM.toString()}.test(location.search)}catch(e){}}
d.classList.add("intro-pending");if(seen)d.classList.add("intro-soft");
}
setTimeout(function(){
if(!w.__nevReveal)d.classList.remove("reveal-ready");
if(!w.__nevIntro)d.classList.remove("intro-pending","intro-soft");
},${BOOT_FAILSAFE_MS});
}catch(e){}})();`;

/**
 * The one global Google Fonts request, used by both documents (§3.1): Figtree
 * (UI/body), Fira Code, Fraunces with SOFT/WONK, Shantell Sans and Sixtyfour.
 * Playfair Display / Stack Sans Text load only on /learn/[slug].
 */
export const GOOGLE_FONTS_URL =
  "https://fonts.googleapis.com/css2?family=Figtree:ital,wght@0,300..900;1,300..900&family=Fira+Code:wght@400..600&family=Fraunces:ital,opsz,wght,SOFT,WONK@0,9..144,100..900,0..100,0..1;1,9..144,100..900,0..100,0..1&family=Shantell+Sans:wght,BNCE,INFM@400..600,-40..40,0..100&family=Sixtyfour:BLED,SCAN@0..100,0..100&display=swap";

/**
 * Playfair Display (opinion titles, drop cap) and Stack Sans Text (article
 * body), loaded only on /learn/[slug] and preloaded when a post link is hovered.
 */
export const ARTICLE_FONTS_URL =
  "https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;700;800;900&family=Stack+Sans+Text:wght@200..700&display=swap";

/**
 * Rendered inside <noscript> in both documents: if JS never runs, every
 * reveal / ripple target is forced to its final state.
 */
export const NOSCRIPT_REVEAL_STYLE =
  "<style>[data-reveal],[data-reveal-group]>*,[data-ripple]{opacity:1!important;translate:none!important;scale:none!important;filter:none!important}</style>";
