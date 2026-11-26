import type { NextRequest } from "next/server";
import { redirectToHostedAuth } from "@/src/lib/auth/routes";

export const dynamic = "force-dynamic";

/** GET /auth/sign-in?returnTo=/path → hosted AuthKit sign-in. */
export function GET(request: NextRequest) {
  return redirectToHostedAuth(request, "sign-in");
}
