// Server auth API (replaces the old Clerk server helpers).
//
//   App Router (server components, route handlers, server actions):
//     const { userId } = await auth();
//     const user = await currentUser();
//   Pages Router (pages/api, getServerSideProps):
//     const { userId } = await getAuth(req);
//
// `userId` is always the WorkOS user id (`user_...`), or null when signed out or
// when WorkOS env vars are missing. Nothing here throws on a missing session.

import type { IncomingMessage } from "node:http";
import {
  MIDDLEWARE_HEADER,
  readCookieFromHeader,
  SESSION_HEADER,
  sessionCookieName,
  type VerifiedSession,
  verifySealedSession,
} from "./session";
import { type AuthUser, toAuthUser } from "./types";

export { isAuthConfigured } from "./session";
export type { AuthUser } from "./types";

export interface AuthResult {
  userId: string | null;
}

type RequestLike = IncomingMessage & { cookies?: Partial<Record<string, string>> };

function headerValue(req: RequestLike, name: string): string | undefined {
  const value = req.headers[name];
  return Array.isArray(value) ? value[0] : value;
}

/** Verified session for an App Router request (reads `next/headers`). */
export async function getAppSession(): Promise<VerifiedSession | null> {
  try {
    const { cookies, headers } = await import("next/headers");
    const [headerList, cookieStore] = await Promise.all([headers(), cookies()]);
    const fromProxy = headerList.get(MIDDLEWARE_HEADER) ? headerList.get(SESSION_HEADER) : null;
    return await verifySealedSession(fromProxy, cookieStore.get(sessionCookieName())?.value);
  } catch {
    // Called outside a request scope (build-time static render, script): signed out.
    return null;
  }
}

/** Verified session for a Pages Router request (NextApiRequest or GSSP `req`). */
export async function getPagesSession(req: RequestLike): Promise<VerifiedSession | null> {
  try {
    const name = sessionCookieName();
    const cookie = req.cookies?.[name] ?? readCookieFromHeader(headerValue(req, "cookie"), name);
    const fromProxy = headerValue(req, MIDDLEWARE_HEADER)
      ? headerValue(req, SESSION_HEADER)
      : undefined;
    return await verifySealedSession(fromProxy, cookie);
  } catch {
    return null;
  }
}

/** App Router: `{ userId }` for the current request. */
export async function auth(): Promise<AuthResult> {
  const session = await getAppSession();
  return { userId: session?.user.id ?? null };
}

/** App Router: the signed-in WorkOS profile in client shape, or null. */
export async function currentUser(): Promise<AuthUser | null> {
  const session = await getAppSession();
  return session ? toAuthUser(session.user) : null;
}

/** Pages Router: `{ userId }` for this request. Async: always `await getAuth(req)`. */
export async function getAuth(req: RequestLike): Promise<AuthResult> {
  const session = await getPagesSession(req);
  return { userId: session?.user.id ?? null };
}
