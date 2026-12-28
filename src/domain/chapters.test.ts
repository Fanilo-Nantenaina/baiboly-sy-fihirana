import { describe, expect, it } from "vitest";
import { chapterTitle, extendRange, rangeLabel } from "./chapters";

describe("chapters", () => {
  it("names the book only when it changes", () => {
    const named = (chapter: number) => `Toko faha ${chapter}`;
    expect(chapterTitle("Eksodosy 2", "Eksodosy", named)).toBe("Toko faha 2");
    expect(chapterTitle("II Petera 1", "I Petera", named)).toBe("II Petera, toko faha 1");
  });

  it("extends a verse to a range, then starts over", () => {
    const one = extendRange(null, 5);
    const range = extendRange(one, 3);
    expect([one, range, extendRange(range, 9)]).toEqual([
      { from: 5, to: 5 },
      { from: 3, to: 5 },
      { from: 9, to: 9 },
    ]);
    expect(rangeLabel("Matio", 21, range)).toBe("Matio 21:3-5");
    expect(rangeLabel("Matio", 21, one)).toBe("Matio 21:5");
  });
});
