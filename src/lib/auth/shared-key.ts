// Shared-key auth for server-to-server routes (netvulo, cron, internal jobs).
//
// Two rules, both learned the hard way:
//   1. Fail closed. `provided !== process.env.KEY` lets everyone in when the
//      env var is unset and the caller sends no header (undefined === undefined).
//   2. Compare in constant time, so the key cannot be guessed byte by byte.

import { createHash, timingSafeEqual } from "node:crypto";

const digest = (value: string) => createHash("sha256").update(value).digest();

/** True only when `expected` is configured and `provided` equals it. */
export function sharedKeyMatches(provided: unknown, expected: string | undefined | null): boolean {
  if (typeof expected !== "string" || expected.length === 0) return false;
  if (typeof provided !== "string" || provided.length === 0) return false;
  // Hashing first gives equal-length buffers without leaking the key's length.
  return timingSafeEqual(digest(provided), digest(expected));
}

type HeaderBag = Record<string, string | string[] | undefined>;

/** Checks a request header against the key held in `process.env[envName]`. */
export function hasSharedKey(headers: HeaderBag, headerName: string, envName: string): boolean {
  return sharedKeyMatches(headers[headerName.toLowerCase()], process.env[envName]);
}

/** Same, for `Authorization: Bearer <key>`. */
export function hasBearerKey(headers: HeaderBag, envName: string): boolean {
  const header = headers.authorization;
  if (typeof header !== "string" || !header.startsWith("Bearer ")) return false;
  return sharedKeyMatches(header.slice("Bearer ".length), process.env[envName]);
}
