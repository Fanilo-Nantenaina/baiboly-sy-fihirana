import { describe, expect, it } from "vitest";
import { chapterTitle, extendRange, rangeLabel, numbersBySection } from "./chapters";

describe("chapters", () => {
  it("names the book only when it changes", () => {
    expect(chapterTitle("Eksodosy 2", "Eksodosy")).toBe("Toko faha 2");
    expect(chapterTitle("II Petera 1", "I Petera")).toBe("II Petera, toko faha 1");
  });

  it("groups verses under the printed summaries", () => {
    const verse = (n: number, heading?: string) => ({ chapter: 1, n, text: "", heading });
    expect(numbersBySection([verse(1), verse(2), verse(3, "Fahaterahana"), verse(4)])).toEqual([
      { heading: undefined, numbers: [1, 2] },
      { heading: "Fahaterahana", numbers: [3, 4] },
    ]);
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
