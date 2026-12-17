import { describe, expect, test } from "bun:test";
import { parseProfileLinks } from "./profile-links";

describe("parseProfileLinks", () => {
  test("accepts service and custom links, dropping unknown fields", () => {
    expect(
      parseProfileLinks([
        { type: "service", serviceKey: "github", url: " https://github.com/x ", extra: 1 },
        { type: "custom", title: "Blog", url: "http://example.com" },
      ]),
    ).toEqual([
      { type: "service", serviceKey: "github", url: "https://github.com/x" },
      { type: "custom", title: "Blog", url: "http://example.com" },
    ]);
  });

  test("rejects non-http URLs", () => {
    for (const url of ["javascript:alert(1)", "data:text/html,hi", "//evil.com", ""]) {
      expect(() => parseProfileLinks([{ type: "custom", title: "x", url }])).toThrow();
    }
  });

  test("rejects malformed input", () => {
    expect(() => parseProfileLinks("nope")).toThrow();
    expect(() => parseProfileLinks(Array(21).fill({}))).toThrow();
    expect(() => parseProfileLinks([{ type: "other", url: "https://a.b" }])).toThrow();
    expect(() => parseProfileLinks([{ type: "service", url: "https://a.b" }])).toThrow();
    expect(() => parseProfileLinks([{ type: "custom", url: "https://a.b" }])).toThrow();
  });
});
