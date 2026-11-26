import type { NextRequest } from "next/server";
import { redirectToHostedAuth } from "@/src/lib/auth/routes";

export const dynamic = "force-dynamic";

/** GET /auth/sign-up?returnTo=/path → hosted AuthKit sign-up. */
export function GET(request: NextRequest) {
  return redirectToHostedAuth(request, "sign-up");
}
