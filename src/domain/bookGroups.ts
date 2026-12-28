import type { Book } from "./types";

export type Testament = "OT" | "NT";

export type BookGroupId =
  "law" | "history" | "poetry" | "prophets" | "gospels" | "paul" | "letters";

const GROUPS: { testament: Testament; id: BookGroupId; last: string }[] = [
  { testament: "OT", id: "law", last: "DEU" },
  { testament: "OT", id: "history", last: "EST" },
  { testament: "OT", id: "poetry", last: "SNG" },
  { testament: "OT", id: "prophets", last: "MAL" },
  { testament: "NT", id: "gospels", last: "ACT" },
  { testament: "NT", id: "paul", last: "PHM" },
  { testament: "NT", id: "letters", last: "REV" },
];

export interface BookGroup {
  id: BookGroupId;
  books: Book[];
}

export function groupBooks(books: Book[], testament: Testament): BookGroup[] {
  let start = 0;
  return GROUPS.flatMap(({ testament: owner, id, last }) => {
    const end = books.findIndex((book) => book.id === last) + 1;
    const members = books.slice(start, end);
    start = end;
    return owner === testament && members.length > 0 ? [{ id, books: members }] : [];
  });
}

const plain = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** « jao » retrouve Jaona et les épîtres de Jaona ; « 1 jao » vaut « I jao ». */
export function booksNamed(books: Book[], input: string): Book[] {
  const term = plain(input.trim()).replace(/^[123](?= ?\D)/, (n) => "i".repeat(Number(n)) + " ");
  const wanted = term.replace(/ +/g, " ");
  return books.filter((book) =>
    [book.name, book.abbrev, ...book.aliases].some((name) => {
      const known = plain(name);
      return known.startsWith(wanted) || known.replace(/^i{1,3} /, "").startsWith(wanted);
    }),
  );
}
