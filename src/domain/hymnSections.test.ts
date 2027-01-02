import { describe, expect, it } from "vitest";
import { groupBySection } from "./hymnSections";
import type { HymnSummary } from "./types";

const hymn = (number: number, part?: string, title: string | null = null): HymnSummary => ({
  number,
  mark: String(number),
  first_line: "",
  author: null,
  section: part ? { part, title } : null,
});

describe("hymn sections", () => {
  it("opens a group whenever the section changes", () => {
    const groups = groupBySection([
      hymn(35, "I", "3"),
      hymn(36, "I", "3"),
      hymn(37, "II", "1"),
      hymn(53, "II", "2"),
      hymn(174, "III"),
    ]);
    expect(groups.map((g) => g.hymns.map((h) => h.number))).toEqual([[35, 36], [37], [53], [174]]);
    expect(groups.map((g) => g.opensPart)).toEqual([true, true, false, true]);
  });

  it("keeps a hymnal without sections in one group", () => {
    const groups = groupBySection([hymn(1), hymn(2)]);
    expect(groups).toHaveLength(1);
    expect(groups[0]?.opensPart).toBe(false);
  });
});
