import { handleAuth } from "@workos-inc/authkit-nextjs";
import { type NextRequest, NextResponse } from "next/server";
import { upsertUserFromWorkos } from "@/src/db/auth";
import { isAuthConfigured, publicOrigin, publicUrl } from "@/src/lib/auth/session";

export const dynamic = "force-dynamic";

/**
 * GET /callback — WorkOS redirects here after hosted sign-in/up
 * (NEXT_PUBLIC_WORKOS_REDIRECT_URI). handleAuth exchanges the code, seals the
 * `wos-session` cookie and sends the visitor back to their returnTo path.
 * The `users` row is upserted here; there is no webhook.
 */
const authHandler = handleAuth({
  returnPathname: "/",
  // Without this the SDK redirects to request.url's origin, http://0.0.0.0:3000 in Docker
  baseURL: publicOrigin(),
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
    return NextResponse.redirect(publicUrl("/?auth_error=1", request));
  },
});

export function GET(request: NextRequest) {
  if (!isAuthConfigured()) return NextResponse.redirect(publicUrl("/", request));
  return authHandler(request);
}
