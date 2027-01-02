import { describe, expect, it } from "vitest";
import { bookOf, sectionsOf } from "./hits";

const hit = (label: string) => ({ target: label, label, snippet: "" });

describe("sections of results", () => {
  it("names the book of a verse", () => {
    expect(bookOf(hit("I Jaona 4:18"))).toBe("I Jaona");
    expect(bookOf(hit("Tonon-kiran’i Solomona 4:10"))).toBe("Tonon-kiran’i Solomona");
  });

  it("opens a section at each new title and keeps the order", () => {
    const hits = ["Matio 1:1", "Matio 2:3", "Marka 1:1"].map(hit);
    const sections = sectionsOf(hits, bookOf);
    expect(sections.map(({ title, hits }) => [title, hits.length])).toEqual([
      ["Matio", 2],
      ["Marka", 1],
    ]);
    expect(sections.flatMap(({ hits }) => hits)).toEqual(hits);
    expect(sectionsOf([], bookOf)).toEqual([]);
  });
});
