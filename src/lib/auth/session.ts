// Server-side session reader shared by the App Router (`auth()`), the Pages
// Router (`getAuth(req)`) and `/api/auth/session`.
//
// It reads the exact cookie `@workos-inc/authkit-nextjs` writes and verifies it
// the same way the SDK does (see node_modules/@workos-inc/authkit-nextjs/src/session.ts):
//   1. The `wos-session` cookie (or WORKOS_COOKIE_NAME) is an iron-session seal of
//      `{ accessToken, refreshToken, user, impersonator? }`, sealed with
//      WORKOS_COOKIE_PASSWORD (`sealData(session, { password, ttl: 0 })`).
//   2. The access token is a JWT verified against the WorkOS JWKS at
//      `${apiBase}/sso/jwks/${WORKOS_CLIENT_ID}`, optionally pinned to WORKOS_ISSUER.
//   3. The sealed `user.id` must equal the token `sub` (the SDK's SEC-1219 check).
//
// The proxy (proxy.ts) refreshes expiring tokens and forwards the refreshed seal on
// the `x-workos-session` request header, after stripping any client-sent
// `x-workos-*` headers. So the header wins over the cookie when present: on the
// request that triggered a refresh, the cookie still holds the old, expired token.
//
// We do not import the SDK's own `withAuth`/`getSessionFromCookie` here: its entry
// point imports `server-only` and `next/headers`, which break Pages Router API
// routes. iron-session and jose are the same libraries (and versions) it uses.
//
// Every failure path returns `null` (signed out); nothing here throws into a page render.

import { unsealData } from "iron-session";
import { createRemoteJWKSet, jwtVerify } from "jose";
import type { WorkosProfile } from "./types";

export const SESSION_HEADER = "x-workos-session";
export const MIDDLEWARE_HEADER = "x-workos-middleware";

export function sessionCookieName() {
  return process.env.WORKOS_COOKIE_NAME || "wos-session";
}

/** True when the env needed to read sessions and run the hosted flow is present. */
export function isAuthConfigured() {
  const password = process.env.WORKOS_COOKIE_PASSWORD ?? "";
  return Boolean(
    process.env.WORKOS_CLIENT_ID &&
      password.length >= 32 &&
      process.env.NEXT_PUBLIC_WORKOS_REDIRECT_URI,
  );
}

/**
 * The browser-facing origin for auth redirects. In the Docker image Next listens
 * on HOSTNAME=0.0.0.0, so `request.url` is http://0.0.0.0:3000/… and must not be
 * used to build redirects. NEXT_PUBLIC_URL wins, then the WorkOS redirect URI's
 * origin, then the request (local dev).
 */
export function publicOrigin(request?: { url: string }): string | undefined {
  const configured = process.env.NEXT_PUBLIC_URL?.trim().replace(/\/+$/, "");
  if (configured) return configured;
  try {
    const redirectUri = process.env.NEXT_PUBLIC_WORKOS_REDIRECT_URI;
    if (redirectUri) return new URL(redirectUri).origin;
  } catch {
    // fall through to the request
  }
  return request ? new URL(request.url).origin : undefined;
}

/** An absolute URL on the public origin, for NextResponse.redirect */
export function publicUrl(path: string, request: { url: string }): URL {
  return new URL(path, publicOrigin(request));
}

interface SealedSession {
  accessToken: string;
  refreshToken: string;
  user: WorkosProfile & Record<string, unknown>;
  impersonator?: { email: string; reason: string | null };
}

export interface VerifiedSession {
  user: WorkosProfile;
  sessionId: string | null;
  accessToken: string;
  /** Epoch seconds of the last interactive sign-in, if the token carries it. */
  authTime: number | null;
}

function apiBaseUrl() {
  const host = process.env.WORKOS_API_HOSTNAME || "api.workos.com";
  const https = process.env.WORKOS_API_HTTPS ? process.env.WORKOS_API_HTTPS === "true" : true;
  const port = process.env.WORKOS_API_PORT ? `:${process.env.WORKOS_API_PORT}` : "";
  return `${https ? "https" : "http"}://${host}${port}`;
}

let jwks: ReturnType<typeof createRemoteJWKSet> | null = null;
function getJwks() {
  // biome-ignore lint/style/noNonNullAssertion: only called after isAuthConfigured()
  jwks ??= createRemoteJWKSet(new URL(`${apiBaseUrl()}/sso/jwks/${process.env.WORKOS_CLIENT_ID!}`));
  return jwks;
}

function expectedIssuer(): string | string[] | undefined {
  const raw = process.env.WORKOS_ISSUER;
  if (!raw) return undefined;
  const list = raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  return list.length <= 1 ? list[0] : list;
}

/**
 * Unseal + verify a sealed AuthKit session. Pass the `x-workos-session` header
 * value first and the cookie value second; the first one that verifies wins.
 */
export async function verifySealedSession(
  ...candidates: Array<string | null | undefined>
): Promise<VerifiedSession | null> {
  if (!isAuthConfigured()) return null;

  for (const sealed of candidates) {
    if (!sealed) continue;
    try {
      const session = await unsealData<SealedSession>(sealed, {
        // biome-ignore lint/style/noNonNullAssertion: checked by isAuthConfigured()
        password: process.env.WORKOS_COOKIE_PASSWORD!,
      });
      if (!session?.accessToken || !session.user?.id) continue;

      const issuer = expectedIssuer();
      const { payload } = await jwtVerify(
        session.accessToken,
        getJwks(),
        issuer ? { issuer } : undefined,
      );
      if (payload.sub && payload.sub !== session.user.id) continue;

      return {
        user: session.user,
        sessionId: typeof payload.sid === "string" ? payload.sid : null,
        accessToken: session.accessToken,
        authTime: typeof payload.auth_time === "number" ? payload.auth_time : null,
      };
    } catch (error) {
      // Expired / tampered tokens are routine (signed out). Anything else is worth a log.
      const code = (error as { code?: string })?.code ?? "";
      if (!code.startsWith("ERR_JWT_") && !code.startsWith("ERR_JWS_")) {
        console.warn("[auth] could not verify session:", (error as Error)?.message ?? error);
      }
    }
  }
  return null;
}

/** Parse one cookie out of a raw Cookie header (for requests without `req.cookies`). */
export function readCookieFromHeader(header: string | undefined, name: string): string | undefined {
  if (!header) return undefined;
  for (const part of header.split(";")) {
    const eq = part.indexOf("=");
    if (eq === -1) continue;
    if (part.slice(0, eq).trim() === name) {
      const value = part.slice(eq + 1).trim();
      try {
        return decodeURIComponent(value);
      } catch {
        return value;
      }
    }
  }
  return undefined;
}
