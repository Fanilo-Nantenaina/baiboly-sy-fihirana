import { describe, expect, it } from "vitest";
import { HOME_BLOCKS, moveBlock, orderedBlocks, showBlock, shownBlocks } from "./home";

const home = { order: [...HOME_BLOCKS], hidden: [] };

describe("home blocks", () => {
  it("moves a block and stops at the ends", () => {
    expect(orderedBlocks(moveBlock(home, "verse", -1)).slice(0, 2)).toEqual(["verse", "sunday"]);
    expect(moveBlock(home, "sunday", -1)).toBe(home);
  });

  it("hides a block without losing its place", () => {
    const hidden = showBlock(home, "verse", false);
    expect(shownBlocks(hidden)).not.toContain("verse");
    expect(shownBlocks(showBlock(hidden, "verse", true))).toEqual(HOME_BLOCKS);
  });

  it("passes over a block that the church does not have", () => {
    const listed = HOME_BLOCKS.filter((block) => block !== "devotion");
    const order = orderedBlocks(moveBlock(home, "moments", -1, listed));
    expect(order.slice(0, 4)).toEqual(["sunday", "moments", "devotion", "verse"]);
  });

  it("gives its usual place to what an older version did not know", () => {
    const known = HOME_BLOCKS.filter((block) => block !== "devotion");
    expect(orderedBlocks({ order: known, hidden: [] })).toEqual(HOME_BLOCKS);
    const moved = { order: ["history" as const, "sunday" as const], hidden: [] };
    expect(orderedBlocks(moved)).toHaveLength(HOME_BLOCKS.length);
    expect(orderedBlocks(moved).slice(0, 3)).toEqual(["history", "sunday", "verse"]);
  });
});
