import { authkit, handleAuthkitProxy } from "@workos-inc/authkit-nextjs";
import { type NextRequest, NextResponse } from "next/server";
import { isAuthConfigured } from "@/src/lib/auth/session";

// Signed-out visitors to these are sent to hosted AuthKit sign-in.
const PROTECTED_PREFIXES = ["/account", "/vault", "/supporter"];
// Never gate the auth flow itself.
const PUBLIC_PREFIXES = ["/auth/", "/callback", "/sign-in", "/sign-up"];

const matchesPrefix = (pathname: string, prefixes: string[]) =>
  prefixes.some((p) => pathname === p || pathname.startsWith(p.endsWith("/") ? p : `${p}/`));

/**
 * Runs AuthKit on every matched request (app/, pages/ and pages/api alike) so
 * expiring sessions are refreshed and the verified seal is forwarded on the
 * `x-workos-session` request header, which src/lib/auth/server.ts reads.
 */
export default async function proxy(request: NextRequest) {
  // Fail soft: without WorkOS env the whole site simply runs signed-out.
  if (!isAuthConfigured()) return NextResponse.next();
  // Stripe webhooks are unauthenticated and need the untouched raw body.
  if (request.nextUrl.pathname.startsWith("/api/stripe/webhook")) return NextResponse.next();

  try {
    const { session, headers, authorizationUrl } = await authkit(request);
    const { pathname } = request.nextUrl;

    if (
      !session.user &&
      authorizationUrl &&
      matchesPrefix(pathname, PROTECTED_PREFIXES) &&
      !matchesPrefix(pathname, PUBLIC_PREFIXES)
    ) {
      return handleAuthkitProxy(request, headers, { redirect: authorizationUrl });
    }

    return handleAuthkitProxy(request, headers);
  } catch (error) {
    console.error("[auth] proxy failed; continuing signed-out:", error);
    return NextResponse.next();
  }
}

export const config = {
  matcher: [
    // Skip Next.js internals and static files
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    // Always run for API routes
    "/(api|trpc)(.*)",
  ],
};
