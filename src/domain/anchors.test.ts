import { describe, expect, it } from "vitest";
import { sectionRead } from "./anchors";

const placed = (...tops: number[]) => tops.map((top, id) => ({ id, top }));

describe("the section being read", () => {
  it("is the last one above the reading line", () => {
    expect(sectionRead(placed(-900, -20, 300, 700), 1000, false)).toBe(2);
  });

  it("is the first one in view while the page still shows its title", () => {
    expect(sectionRead(placed(600, 800, 1400), 1000, false)).toBe(0);
  });

  it("is the last one at the bottom of the page, however short", () => {
    expect(sectionRead(placed(-900, 300, 850), 1000, true)).toBe(2);
  });

  it("is none when nothing is placed", () => {
    expect(sectionRead([], 1000, false)).toBeNull();
  });
});
