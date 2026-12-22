import { describe, expect, it } from "vitest";
import { splitLinks } from "./links";

const link = (text: string, query: string) => ({
  at: text.indexOf(query),
  len: query.length,
  query,
});

describe("splitLinks", () => {
  const verse = "Hoy Izy (Sal. 95. 11) ary (Gen. 2. 2).";
  const links = [link(verse, "Sal. 95. 11"), link(verse, "Gen. 2. 2")];

  it("keeps the whole text around the links", () => {
    const parts = splitLinks(verse, links);
    expect(parts.map((part) => part.text).join("")).toBe(verse);
    expect(parts.flatMap((part) => part.query ?? [])).toEqual(["Sal. 95. 11", "Gen. 2. 2"]);
  });

  it("only links what belongs to the segment", () => {
    const start = verse.indexOf("ary");
    const parts = splitLinks(verse.slice(start), links, start);
    expect(parts).toEqual([
      { text: "ary (" },
      { text: "Gen. 2. 2", query: "Gen. 2. 2" },
      { text: ")." },
    ]);
  });
});
