import { describe, expect, it } from "vitest";
import {
  availableFilters,
  byBook,
  filterAnnotations,
  noteTarget,
  sharedColor,
} from "./annotations";
import type { AnnotatedVerse } from "./types";

const verse = (n: number, rest: Partial<AnnotatedVerse> = {}): AnnotatedVerse => ({
  book: "JHN",
  book_name: "Jaona",
  chapter: 3,
  n,
  label: `Jaona 3:${n}`,
  text: "",
  updated: 0,
  ...rest,
});

describe("annotations", () => {
  const verses = [
    verse(16, { color: "green", note: "Fitiavana" }),
    verse(17, { color: "blue" }),
    verse(1, { book: "ACT", book_name: "Asa", note: "Pentekosta" }),
  ];

  it("offers only the filters that match something", () => {
    expect(availableFilters(verses)).toEqual(["all", "green", "blue", "notes"]);
    expect(filterAnnotations(verses, "notes").map((v) => v.label)).toEqual([
      "Jaona 3:16",
      "Jaona 3:1",
    ]);
    expect(filterAnnotations(verses, "blue")).toEqual([verses[1]]);
  });

  it("groups by book", () => {
    expect(byBook(verses).map((g) => [g.book, g.verses.length])).toEqual([
      ["Jaona", 2],
      ["Asa", 1],
    ]);
  });

  it("puts the note on the first verse of the selection", () => {
    expect(noteTarget([verse(17), verse(4), verse(9)])?.n).toBe(4);
    expect(noteTarget([])).toBeUndefined();
  });

  it("reports a color only when the whole selection shares it", () => {
    expect(sharedColor([verses[0], verses[0]])).toBe("green");
    expect(sharedColor([verses[0], undefined])).toBeUndefined();
  });
});
