import { NextResponse } from "next/server";
import { getOrCreateUserByWorkosId } from "@/src/db/auth";
import { getAppSession } from "@/src/lib/auth/server";
import { type SessionResponse, toAuthUser } from "@/src/lib/auth/types";

export const dynamic = "force-dynamic";

const noStore = { "Cache-Control": "private, no-store, max-age=0", Vary: "Cookie" };

/** GET /api/auth/session — backs the client AuthProvider in both routers. */
export async function GET() {
  const session = await getAppSession();
  if (!session) {
    return NextResponse.json({ user: null } satisfies SessionResponse, { headers: noStore });
  }

  let username: string | null = null;
  let displayName: string | null = null;
  try {
    const row = await getOrCreateUserByWorkosId(session.user.id, session.user);
    username = row?.username ?? null;
    displayName = row?.displayName && row.displayName !== "User" ? row.displayName : null;
  } catch (error) {
    console.error("[auth] session user lookup failed:", error);
  }

  return NextResponse.json(
    { user: toAuthUser(session.user, username, displayName) } satisfies SessionResponse,
    {
      headers: noStore,
    },
  );
}
