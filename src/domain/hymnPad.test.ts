import { describe, expect, it } from "vitest";
import { hymnsTyped, reachableDigits } from "./hymnPad";

const index = ["1", "2", "10", "24", "240", "240b"].map((mark, number) => ({
  number,
  mark,
  first_line: "",
  author: null,
  section: null,
}));

describe("hymn pad", () => {
  it("only offers digits that lead to a hymn", () => {
    expect([...reachableDigits(index, "")]).toEqual(["1", "2"]);
    expect([...reachableDigits(index, "24")]).toEqual(["0"]);
    expect(reachableDigits(index, "240").size).toBe(0);
  });

  it("recognises the typed hymn", () => {
    expect(hymnsTyped(index, "24").map(({ mark }) => mark)).toEqual(["24"]);
    expect(hymnsTyped(index, "")).toEqual([]);
  });

  it("offers every hymn of a page", () => {
    expect(hymnsTyped(index, "240").map(({ mark }) => mark)).toEqual(["240", "240b"]);
  });
});
