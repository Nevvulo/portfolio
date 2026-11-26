import { and, eq, isNull, sql } from "drizzle-orm";
import { getAppSession } from "@/src/lib/auth/server";
import { fullNameOf, type WorkosProfile } from "@/src/lib/auth/types";
import { db } from "./index";
import { users } from "./schema";

/**
 * The site creator is CREATOR_WORKOS_ID, or (before that id is known) whoever
 * signs in with CREATOR_EMAIL. The email route exists so the very first sign-in
 * on a fresh WorkOS environment adopts the legacy creator row below; AuthKit
 * only hands out emails it has verified.
 */
function isCreatorProfile(workosId: string, email: string | null) {
  const id = process.env.CREATOR_WORKOS_ID;
  if (id) return workosId === id;
  const creatorEmail = process.env.CREATOR_EMAIL?.trim().toLowerCase();
  return Boolean(creatorEmail) && email?.trim().toLowerCase() === creatorEmail;
}

function displayNameOf(profile?: WorkosProfile | null) {
  if (!profile) return "User";
  return fullNameOf(profile) || profile.email?.split("@")[0] || "User";
}

/**
 * Insert or refresh the `users` row for a WorkOS user. Called from the auth
 * callback (`app/callback/route.ts`) and lazily from getCurrentUser.
 *
 * On an existing row only `email` is always refreshed; displayName/avatarUrl are
 * filled only while empty so in-app edits (custom avatar, display name) stick.
 */
export async function upsertUserFromWorkos(profile: WorkosProfile) {
  const workosId = profile.id;
  const email = profile.email || null;
  const creator = isCreatorProfile(workosId, email);
  const displayName = displayNameOf(profile);
  const avatarUrl = profile.profilePictureUrl ?? null;

  // First creator sign-in after the Clerk → WorkOS move: adopt the legacy creator
  // row (it owns every post) instead of creating a second, empty creator.
  if (creator) {
    const existing = await db.query.users.findFirst({ where: eq(users.workosId, workosId) });
    if (existing) {
      // fall through to the normal upsert to refresh email etc.
    } else {
      const legacy = await db.query.users.findFirst({
        where: and(eq(users.isCreator, true), isNull(users.workosId)),
        orderBy: (u, { asc }) => [asc(u.id)],
      });
      if (legacy) {
        const [claimed] = await db
          .update(users)
          .set({ workosId, email })
          .where(eq(users.id, legacy.id))
          .returning();
        if (claimed) return claimed;
      }
    }
  }

  const [row] = await db
    .insert(users)
    .values({ workosId, email, displayName, avatarUrl, isCreator: creator })
    .onConflictDoUpdate({
      target: users.workosId,
      set: {
        email,
        displayName: sql`coalesce(nullif(${users.displayName}, 'User'), ${displayName})`,
        avatarUrl: sql`coalesce(${users.avatarUrl}, ${avatarUrl})`,
        // never downgrade: a manually granted creator flag survives a missing env var
        ...(creator ? { isCreator: true } : {}),
      },
    })
    .returning();

  return row ?? null;
}

/**
 * Look up a user by WorkOS id, auto-creating if not found. `profile` (the
 * session's WorkOS user) is used to populate a new row; without it the row gets
 * placeholder values until the next sign-in fills them.
 */
export async function getOrCreateUserByWorkosId(workosId: string, profile?: WorkosProfile | null) {
  const existing = await db.query.users.findFirst({
    where: eq(users.workosId, workosId),
  });
  if (existing) return existing;

  return upsertUserFromWorkos(
    profile && profile.id === workosId
      ? profile
      : { id: workosId, email: "", firstName: null, lastName: null, profilePictureUrl: null },
  );
}

/**
 * Get the current user from the database (or null if not authenticated).
 * Auto-creates the user on first sign-in if they don't exist yet.
 */
export async function getCurrentUser() {
  const session = await getAppSession();
  if (!session) return null;
  return getOrCreateUserByWorkosId(session.user.id, session.user);
}

/**
 * Require an authenticated user — throws if not logged in or not found.
 */
export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) {
    throw new Error("Authentication required");
  }
  return user;
}

/**
 * Require the creator (admin) — throws if not the site creator.
 */
export async function requireCreator() {
  const user = await requireUser();
  if (!user.isCreator) {
    throw new Error("Creator access required");
  }
  return user;
}

/**
 * Require staff or creator — throws if not staff+.
 */
export async function requireStaff() {
  const user = await requireUser();
  if (!user.isCreator && (user.role ?? 0) < 1) {
    throw new Error("Staff access required");
  }
  return user;
}
