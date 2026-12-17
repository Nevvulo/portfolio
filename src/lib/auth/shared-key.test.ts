import { afterEach, describe, expect, test } from "bun:test";
import { hasBearerKey, hasSharedKey, sharedKeyMatches } from "./shared-key";

const ENV = "TEST_SHARED_KEY";
afterEach(() => {
  delete process.env[ENV];
});

describe("sharedKeyMatches", () => {
  test("accepts the exact key only", () => {
    expect(sharedKeyMatches("s3cret-key", "s3cret-key")).toBe(true);
    expect(sharedKeyMatches("s3cret-kez", "s3cret-key")).toBe(false);
    expect(sharedKeyMatches("s3cret", "s3cret-key")).toBe(false);
    expect(sharedKeyMatches("s3cret-key-and-more", "s3cret-key")).toBe(false);
  });

  test("an unset key admits nobody, including a caller who sends nothing", () => {
    // This is the bug: `undefined !== undefined` is false, so the old check let this through.
    expect(sharedKeyMatches(undefined, undefined)).toBe(false);
    expect(sharedKeyMatches("", "")).toBe(false);
    expect(sharedKeyMatches("anything", undefined)).toBe(false);
    expect(sharedKeyMatches("undefined", undefined)).toBe(false);
  });

  test("a repeated header (array) is refused", () => {
    expect(sharedKeyMatches(["s3cret-key", "s3cret-key"], "s3cret-key")).toBe(false);
  });
});

describe("hasSharedKey / hasBearerKey", () => {
  test("reads the header and the env var", () => {
    process.env[ENV] = "k1";
    expect(hasSharedKey({ "x-api-key": "k1" }, "X-Api-Key", ENV)).toBe(true);
    expect(hasSharedKey({ "x-api-key": "k2" }, "x-api-key", ENV)).toBe(false);
    expect(hasSharedKey({}, "x-api-key", ENV)).toBe(false);
  });

  test("fails closed when the env var is missing", () => {
    expect(hasSharedKey({}, "x-api-key", ENV)).toBe(false);
    expect(hasBearerKey({ authorization: "Bearer undefined" }, ENV)).toBe(false);
    expect(hasBearerKey({}, ENV)).toBe(false);
  });

  test("bearer form", () => {
    process.env[ENV] = "k1";
    expect(hasBearerKey({ authorization: "Bearer k1" }, ENV)).toBe(true);
    expect(hasBearerKey({ authorization: "Bearer k2" }, ENV)).toBe(false);
    expect(hasBearerKey({ authorization: "k1" }, ENV)).toBe(false);
  });
});
