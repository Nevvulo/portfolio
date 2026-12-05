// Shared, client-safe auth types. No server imports here: this file is pulled
// into both the browser bundle (src/lib/auth/index.tsx) and server helpers.

/** The signed-in person, as the client sees them. `id` is the WorkOS user id. */
export interface AuthUser {
  id: string;
  email: string | null;
  firstName: string | null;
  lastName: string | null;
  fullName: string | null;
  /** WorkOS has no usernames; this is the site username from the `users` row, if one is set. */
  username: string | null;
  /** The site display name from the `users` row (what the UI greets with), if known. */
  displayName: string | null;
  imageUrl: string | null;
}

/** Shape returned by `GET /api/auth/session`. */
export interface SessionResponse {
  user: AuthUser | null;
}

/** The subset of a WorkOS `User` we read. Kept structural so callers can pass the SDK type. */
export interface WorkosProfile {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  name?: string | null;
  profilePictureUrl: string | null;
}

export function fullNameOf(profile: Pick<WorkosProfile, "firstName" | "lastName" | "name">) {
  return (
    profile.name?.trim() ||
    [profile.firstName, profile.lastName].filter(Boolean).join(" ").trim() ||
    null
  );
}

export function toAuthUser(
  profile: WorkosProfile,
  username: string | null = null,
  displayName: string | null = null,
): AuthUser {
  return {
    id: profile.id,
    email: profile.email || null,
    firstName: profile.firstName,
    lastName: profile.lastName,
    fullName: fullNameOf(profile),
    username,
    displayName,
    imageUrl: profile.profilePictureUrl,
  };
}

/**
 * Only same-origin relative paths are allowed as post-auth destinations.
 * Rejects protocol-relative (`//evil.com`), backslash tricks and absolute URLs.
 */
export function safeReturnTo(value: string | null | undefined, fallback = "/"): string {
  if (!value || typeof value !== "string") return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return fallback;
  try {
    const parsed = new URL(value, "http://local.invalid");
    if (parsed.origin !== "http://local.invalid") return fallback;
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallback;
  }
}
