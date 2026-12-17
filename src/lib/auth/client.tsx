"use client";

// Client auth API (replaces the old Clerk client helpers). Works the same under
// app/providers.tsx and pages/_app.tsx: state comes from GET /api/auth/session,
// not from AuthKit's server-action based hooks (those don't exist in pages/).
//
// Loading behaviour: until the first session fetch resolves, `isLoaded` is
// false, <SignedIn> renders nothing and <SignedOut> renders its children (most
// visitors are signed out, so the public page paints immediately).
//
// Returning members: the last known user is cached in localStorage and used for
// the first client render (validated by the fetch right after), and the head
// boot script (lib/theme-boot.ts) sets html[data-auth="in"] before first paint
// so `<SignedOut prePaint>` blocks never flash. Both are kept in step with every
// session response here.

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { AUTH_CACHE_KEY, AUTH_HINT_COOKIE } from "@/lib/theme-boot";
import type { AuthUser, SessionResponse } from "./types";

const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

function readCachedUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem(AUTH_CACHE_KEY);
    const parsed = raw ? (JSON.parse(raw) as AuthUser) : null;
    return parsed && typeof parsed.id === "string" ? parsed : null;
  } catch {
    return null;
  }
}

/** Keep the cached user, the hint cookie and html[data-auth] in step with the session */
function rememberUser(user: AuthUser | null) {
  try {
    const root = document.documentElement;
    const secure = location.protocol === "https:" ? "; Secure" : "";
    if (user) {
      localStorage.setItem(AUTH_CACHE_KEY, JSON.stringify(user));
      // biome-ignore lint/suspicious/noDocumentCookie: a plain readable hint, no Cookie Store API in Safari
      document.cookie = `${AUTH_HINT_COOKIE}=1; Path=/; Max-Age=34560000; SameSite=Lax${secure}`;
      root.dataset.auth = "in";
    } else {
      localStorage.removeItem(AUTH_CACHE_KEY);
      // biome-ignore lint/suspicious/noDocumentCookie: see above
      document.cookie = `${AUTH_HINT_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax${secure}`;
      delete root.dataset.auth;
    }
  } catch {
    /* storage blocked: the hint just doesn't apply */
  }
}

interface AuthState {
  isLoaded: boolean;
  user: AuthUser | null;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

const REFETCH_ON_FOCUS_AFTER_MS = 60_000;

export function AuthProvider({
  children,
  initialUser,
}: {
  children: React.ReactNode;
  /** Optional server-known user; skips the loading state when provided. */
  initialUser?: AuthUser | null;
}) {
  const [state, setState] = useState<{ isLoaded: boolean; user: AuthUser | null }>(() => ({
    isLoaded: initialUser !== undefined,
    user: initialUser ?? null,
  }));
  const lastFetch = useRef(0);
  const inflight = useRef<Promise<void> | null>(null);

  const refresh = useCallback(() => {
    if (inflight.current) return inflight.current;
    lastFetch.current = Date.now();
    inflight.current = fetch("/api/auth/session", { credentials: "same-origin", cache: "no-store" })
      .then((res) => (res.ok ? (res.json() as Promise<SessionResponse>) : { user: null }))
      .then((data) => {
        rememberUser(data.user ?? null);
        setState({ isLoaded: true, user: data.user ?? null });
      })
      .catch(() => setState((prev) => ({ isLoaded: true, user: prev.user })))
      .finally(() => {
        inflight.current = null;
      });
    return inflight.current;
  }, []);

  // Returning member: render from the cached user before the session fetch lands.
  // A layout effect, so it applies after hydration (which must match the
  // signed-out server HTML) but before that frame paints.
  useIsomorphicLayoutEffect(() => {
    if (initialUser !== undefined) return;
    const cached = readCachedUser();
    if (cached) setState((prev) => (prev.isLoaded ? prev : { isLoaded: true, user: cached }));
    // initialUser only matters on mount
  }, []);

  useEffect(() => {
    void refresh();
    const onFocus = () => {
      if (Date.now() - lastFetch.current > REFETCH_ON_FOCUS_AFTER_MS) void refresh();
    };
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [refresh]);

  const value = useMemo<AuthState>(() => ({ ...state, refresh }), [state, refresh]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

const signedOutFallback: AuthState = { isLoaded: true, user: null, refresh: async () => {} };

function useAuthState(): AuthState {
  // Outside a provider (e.g. an isolated test render) behave as signed out.
  return useContext(AuthContext) ?? signedOutFallback;
}

export function useUser(): { isLoaded: boolean; isSignedIn: boolean; user: AuthUser | null } {
  const { isLoaded, user } = useAuthState();
  return { isLoaded, isSignedIn: Boolean(user), user };
}

/** Full-page navigation to the sign-out route (clears the cookie, ends the WorkOS session). */
export async function signOut(): Promise<void> {
  rememberUser(null);
  window.location.assign("/auth/sign-out");
}

export function useAuth(): {
  isLoaded: boolean;
  isSignedIn: boolean;
  userId: string | null;
  signOut: () => Promise<void>;
  /** Re-read the session (e.g. after linking an account). */
  refresh: () => Promise<void>;
} {
  const { isLoaded, user, refresh } = useAuthState();
  return { isLoaded, isSignedIn: Boolean(user), userId: user?.id ?? null, signOut, refresh };
}

export function SignedIn({ children }: { children?: React.ReactNode }) {
  const { isLoaded, user } = useAuthState();
  return isLoaded && user ? children : null;
}

export function SignedOut({
  children,
  prePaint = false,
}: {
  children?: React.ReactNode;
  /**
   * Also hide this block before first paint when the browser is probably signed
   * in (html[data-auth="in"], see lib/theme-boot.ts), so it never flashes for
   * returning members. Wraps the children in a `display: contents` div.
   */
  prePaint?: boolean;
}) {
  const { user } = useAuthState();
  if (user) return null;
  return prePaint ? (
    <div data-signed-out-only="" style={{ display: "contents" }}>
      {children}
    </div>
  ) : (
    children
  );
}

function currentPath() {
  if (typeof window === "undefined") return "/";
  return `${window.location.pathname}${window.location.search}`;
}

/** URL of the sign-in (or sign-up) route that bounces to hosted AuthKit. */
export function signInUrl(
  returnTo: string = currentPath(),
  screen: "sign-in" | "sign-up" = "sign-in",
) {
  return `/auth/${screen}?returnTo=${encodeURIComponent(returnTo)}`;
}

interface SignInButtonProps {
  children?: React.ReactNode;
  /** Path to come back to after sign-in. Defaults to the current page. */
  returnTo?: string;
  /** Clerk-compat aliases for `returnTo`. */
  forceRedirectUrl?: string;
  fallbackRedirectUrl?: string;
  /** Open the sign-up screen instead of sign-in. */
  signUp?: boolean;
  /** Clerk-compat; ignored (AuthKit is always a full-page redirect). */
  mode?: "modal" | "redirect";
}

/** Wraps a single child (usually a button) and makes it start sign-in on click. */
export function SignInButton({
  children,
  returnTo,
  forceRedirectUrl,
  fallbackRedirectUrl,
  signUp = false,
}: SignInButtonProps) {
  const go = () => {
    window.location.assign(
      signInUrl(
        returnTo ?? forceRedirectUrl ?? fallbackRedirectUrl ?? currentPath(),
        signUp ? "sign-up" : "sign-in",
      ),
    );
  };

  if (React.isValidElement<{ onClick?: (e: React.MouseEvent) => void }>(children)) {
    const childOnClick = children.props.onClick;
    return React.cloneElement(children, {
      onClick: (event: React.MouseEvent) => {
        childOnClick?.(event);
        if (!event.defaultPrevented) go();
      },
    });
  }

  return (
    <button type="button" onClick={go}>
      {children ?? (signUp ? "Sign up" : "Sign in")}
    </button>
  );
}

export function SignUpButton(props: Omit<SignInButtonProps, "signUp">) {
  return <SignInButton {...props} signUp />;
}
