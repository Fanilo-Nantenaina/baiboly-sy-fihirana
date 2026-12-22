import { describe, expect, it } from "vitest";
import { hymnTyped, reachableDigits } from "./hymnPad";

const index = [1, 2, 10, 24, 240].map((number) => ({ number, first_line: "", section: null }));

describe("hymn pad", () => {
  it("only offers digits that lead to a hymn", () => {
    expect([...reachableDigits(index, "")]).toEqual(["1", "2"]);
    expect([...reachableDigits(index, "24")]).toEqual(["0"]);
    expect(reachableDigits(index, "240").size).toBe(0);
  });

  it("recognises the typed hymn", () => {
    expect(hymnTyped(index, "24")?.number).toBe(24);
    expect(hymnTyped(index, "")).toBeUndefined();
  });
});
