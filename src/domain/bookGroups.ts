import type { Book } from "./types";

export type Testament = "OT" | "NT";

const GROUPS: { testament: Testament; title: string; last: string }[] = [
  { testament: "OT", title: "Lalàna", last: "DEU" },
  { testament: "OT", title: "Tantara", last: "EST" },
  { testament: "OT", title: "Tononkalo sy fahendrena", last: "SNG" },
  { testament: "OT", title: "Mpaminany", last: "MAL" },
  { testament: "NT", title: "Filazantsara sy Asa", last: "ACT" },
  { testament: "NT", title: "Epistilin’i Paoly", last: "PHM" },
  { testament: "NT", title: "Epistily hafa sy Apokalypsy", last: "REV" },
];

export interface BookGroup {
  title: string;
  books: Book[];
}

export function groupBooks(books: Book[], testament: Testament): BookGroup[] {
  let start = 0;
  return GROUPS.flatMap(({ testament: owner, title, last }) => {
    const end = books.findIndex((book) => book.id === last) + 1;
    const members = books.slice(start, end);
    start = end;
    return owner === testament && members.length > 0 ? [{ title, books: members }] : [];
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
