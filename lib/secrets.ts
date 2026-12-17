import { createHash, timingSafeEqual } from "node:crypto";

/**
 * Constant-time check of a caller-supplied secret against an env value.
 *
 * Fails closed: an unset or empty expected secret never matches, so a route
 * guarded by an env var that was forgotten in deploy rejects everyone rather
 * than letting `undefined === undefined` through. Both sides are hashed first
 * so the comparison doesn't leak the secret's length either.
 */
export function secretMatches(
  provided: string | string[] | null | undefined,
  expected: string | null | undefined,
): boolean {
  if (!expected || typeof provided !== "string" || provided.length === 0) return false;
  const a = createHash("sha256").update(provided).digest();
  const b = createHash("sha256").update(expected).digest();
  return timingSafeEqual(a, b);
}

/** Pulls the token out of an `Authorization: Bearer <token>` header. */
export function bearerToken(header: string | null | undefined): string | null {
  if (!header) return null;
  const match = /^Bearer\s+(.+)$/i.exec(header.trim());
  return match?.[1] ?? null;
}
