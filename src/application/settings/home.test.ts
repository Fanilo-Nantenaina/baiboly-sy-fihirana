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

  it("adds at the end what an older version did not know", () => {
    const old = { order: ["history" as const, "sunday" as const], hidden: [] };
    expect(orderedBlocks(old)).toHaveLength(HOME_BLOCKS.length);
    expect(orderedBlocks(old).slice(0, 2)).toEqual(["history", "sunday"]);
  });
});
