import { signOut } from "@workos-inc/authkit-nextjs";
import { cookies } from "next/headers";
import { type NextRequest, NextResponse } from "next/server";
import { AUTH_HINT_COOKIE } from "@/lib/theme-boot";
import { isAuthConfigured, publicUrl, sessionCookieName } from "@/src/lib/auth/session";

export const dynamic = "force-dynamic";

/**
 * GET or POST /auth/sign-out — clears the session cookie and ends the WorkOS
 * session. WorkOS then redirects to the dashboard's default sign-out redirect.
 */
async function handle(request: NextRequest) {
  (await cookies()).delete(AUTH_HINT_COOKIE);
  if (!isAuthConfigured()) {
    (await cookies()).delete(sessionCookieName());
    return NextResponse.redirect(publicUrl("/", request), 303);
  }
  // signOut() deletes the cookie, then redirect()s (throws NEXT_REDIRECT) to the
  // WorkOS logout URL, or to "/" when there was no session.
  await signOut();
  return NextResponse.redirect(publicUrl("/", request), 303);
}

export const GET = handle;
export const POST = handle;
