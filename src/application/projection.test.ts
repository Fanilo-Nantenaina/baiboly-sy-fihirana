import { describe, expect, it } from "vitest";
import type { Hymn } from "../domain/types";
import { slidesOf } from "./projection";

const hymn: Hymn = {
  hymnal: "ffpm",
  hymnal_name: "Fihirana FFPM",
  number: 7,
  mark: "7",
  title: null,
  section: null,
  subtitle: null,
  note: null,
  first_line: "a",
  stanzas: [
    { n: 1, lines: ["a"], refrain_after: true },
    { n: 2, lines: ["b"], refrain_after: false },
  ],
  refrain: ["r"],
  refrain_first: false,
};

describe("projection", () => {
  it("inserts the refrain where it is sung", () => {
    const slides = slidesOf({ type: "hymn", value: hymn });
    expect(slides.map((slide) => slide.lines[0])).toEqual(["a", "r", "b"]);
    expect(slides[2].caption).toBe("Fihirana FFPM 7 · 2/2");
  });

  it("opens with a refrain sung first", () => {
    const slides = slidesOf({ type: "hymn", value: { ...hymn, refrain_first: true } });
    expect(slides.map((slide) => slide.lines[0])).toEqual(["r", "a", "r", "b"]);
  });

  it("shows nothing for a search", () => {
    const empty = { total: 0, hits: [] };
    expect(slidesOf({ type: "search", value: { hymns: empty, verses: empty } })).toEqual([]);
  });
});
