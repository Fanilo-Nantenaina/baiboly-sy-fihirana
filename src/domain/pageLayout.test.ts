import { describe, expect, it } from "vitest";
import { blocksOf } from "./pageLayout";
import type { Verse } from "./types";

const verse = (n: number, text: string, rest: Partial<Verse> = {}): Verse => ({
  chapter: 4,
  n,
  text,
  ...rest,
});

describe("page layout", () => {
  it("lets verses follow each other until the book breaks the line", () => {
    const blocks = blocksOf([
      verse(1, "Ary Adama"),
      verse(2, "Ary Abela"),
      verse(3, "Hoy izy : Ry Ada", {
        breaks: [
          { at: 0, kind: "paragraph" },
          { at: 10, kind: "line" },
        ],
      }),
      verse(4, "Tapitra", { heading: "Ny taranaka" }),
    ]);
    expect(blocks.map(({ kind, segments }) => [kind, segments.map(({ text }) => text)])).toEqual([
      ["paragraph", ["Ary Adama", "Ary Abela"]],
      ["paragraph", ["Hoy izy :"]],
      ["line", ["Ry Ada"]],
      ["paragraph", ["Tapitra"]],
    ]);
    expect(blocks[2].segments[0]).toMatchObject({ opens: false, closes: true });
    expect(blocks[3].heading).toBe("Ny taranaka");
  });
});
