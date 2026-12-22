import { describe, expect, it } from "vitest";
import { booksNamed, groupBooks } from "./bookGroups";
import type { Book } from "./types";

const book = (id: string, name: string, testament: string): Book => ({
  id,
  name,
  testament,
  order: 0,
  title: name,
  abbrev: name.slice(0, 6),
  aliases: [],
  chapters: 1,
});

const books = [
  book("GEN", "Genesisy", "OT"),
  book("DEU", "Deoteronomia", "OT"),
  book("EST", "Estera", "OT"),
  book("SNG", "Tonon-kiran’i Solomona", "OT"),
  book("MAL", "Malakia", "OT"),
  book("JHN", "Jaona", "NT"),
  book("ACT", "Asan’ny Apostoly", "NT"),
  book("PHM", "Filemona", "NT"),
  book("1JN", "I Jaona", "NT"),
  book("REV", "Apokalypsy", "NT"),
];

const ids = (found: Book[]) => found.map(({ id }) => id);

describe("book groups", () => {
  it("keeps every book of a testament once, in order", () => {
    const all = (["OT", "NT"] as const).flatMap((t) => groupBooks(books, t));
    expect(ids(all.flatMap((group) => group.books))).toEqual(ids(books));
    expect(groupBooks(books, "NT").map((group) => group.books.length)).toEqual([2, 1, 2]);
  });

  it("finds numbered books with or without their number", () => {
    expect(ids(booksNamed(books, "jao"))).toEqual(["JHN", "1JN"]);
    expect(ids(booksNamed(books, "1 jao"))).toEqual(["1JN"]);
    expect(ids(booksNamed(books, "I Jao"))).toEqual(["1JN"]);
  });
});
