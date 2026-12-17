import { describe, expect, test } from "bun:test";
import { countWords } from "./count-words";

describe("countWords", () => {
  test("counts prose and ignores markdown syntax", () => {
    expect(countWords("# Hello there\n\nSome **bold** _words_ here.")).toBe(6);
  });

  test("keeps link text and drops code", () => {
    expect(
      countWords(
        "See [the docs](https://example.com) and run `npm i` now\n\n```ts\nconst x = 1;\n```",
      ),
    ).toBe(6);
  });

  test("returns 0 for empty or markup-only content", () => {
    expect(countWords("")).toBe(0);
    expect(countWords("## ** __ ~~")).toBe(0);
  });
});
