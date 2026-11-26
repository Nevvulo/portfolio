import { handleAuth } from "@workos-inc/authkit-nextjs";
import { type NextRequest, NextResponse } from "next/server";
import { upsertUserFromWorkos } from "@/src/db/auth";
import { isAuthConfigured } from "@/src/lib/auth/session";

export const dynamic = "force-dynamic";

/**
 * GET /callback — WorkOS redirects here after hosted sign-in/up
 * (NEXT_PUBLIC_WORKOS_REDIRECT_URI). handleAuth exchanges the code, seals the
 * `wos-session` cookie and sends the visitor back to their returnTo path.
 * The `users` row is upserted here; there is no webhook.
 */
const authHandler = handleAuth({
  returnPathname: "/",
  onSuccess: async ({ user }) => {
    try {
      await upsertUserFromWorkos(user);
    } catch (error) {
      // Don't block sign-in on a DB hiccup: getCurrentUser() creates the row lazily.
      console.error("[auth] user upsert on callback failed:", error);
    }
  },
  onError: ({ error, request }) => {
    console.error("[auth] callback failed:", error);
    return NextResponse.redirect(new URL("/?auth_error=1", request.url));
  },
});

export function GET(request: NextRequest) {
  if (!isAuthConfigured()) return NextResponse.redirect(new URL("/", request.url));
  return authHandler(request);
}
