// Route-handler helpers for app/auth/*. App Router only (imports the AuthKit SDK,
// which pulls in `server-only` and `next/headers`).
import { getSignInUrl, getSignUpUrl } from "@workos-inc/authkit-nextjs";
import { type NextRequest, NextResponse } from "next/server";
import { isAuthConfigured, publicUrl } from "./session";
import { safeReturnTo } from "./types";

/** Redirect to the hosted AuthKit page; sets the one-time PKCE cookie on the way. */
export async function redirectToHostedAuth(request: NextRequest, screen: "sign-in" | "sign-up") {
  const returnTo = safeReturnTo(request.nextUrl.searchParams.get("returnTo"));

  if (!isAuthConfigured()) {
    // Fail soft: without WorkOS env the site stays signed-out instead of 500ing.
    console.warn("[auth] WorkOS env vars missing; sign-in is unavailable");
    return NextResponse.redirect(publicUrl(returnTo, request));
  }

  const url =
    screen === "sign-up" ? await getSignUpUrl({ returnTo }) : await getSignInUrl({ returnTo });
  return NextResponse.redirect(url);
}
