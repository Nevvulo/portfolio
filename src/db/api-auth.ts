/**
 * Pages Router auth helpers.
 *
 * App Router code uses src/db/auth.ts (reads `next/headers`); pages/api routes
 * and getServerSideProps use these, which read the WorkOS session from `req`.
 */
import type { IncomingMessage } from "node:http";
import { getPagesSession } from "@/src/lib/auth/server";
import { getOrCreateUserByWorkosId } from "./auth";

type RequestLike = IncomingMessage & { cookies?: Partial<Record<string, string>> };

export async function getCurrentUserApi(req: RequestLike) {
  const session = await getPagesSession(req);
  if (!session) return null;
  return getOrCreateUserByWorkosId(session.user.id, session.user);
}

export async function requireUserApi(req: RequestLike) {
  const user = await getCurrentUserApi(req);
  if (!user) throw new Error("Authentication required");
  return user;
}

export async function requireCreatorApi(req: RequestLike) {
  const user = await requireUserApi(req);
  if (!user.isCreator) throw new Error("Creator access required");
  return user;
}

export async function requireStaffApi(req: RequestLike) {
  const user = await requireUserApi(req);
  if (!user.isCreator && (user.role ?? 0) < 1) {
    throw new Error("Staff access required");
  }
  return user;
}
