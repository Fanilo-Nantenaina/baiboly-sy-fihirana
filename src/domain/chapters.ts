import type { Verse } from "./types";

export const chapterName = (chapter: number) => `Toko faha ${chapter}`;

/** « Eksodosy 2 » devient « Toko faha 2 » ; le livre n’est nommé que s’il change. */
export function chapterTitle(label: string, currentBook: string): string {
  const match = /^(.+) (\d+)$/.exec(label);
  if (!match) return label;
  const [, book, chapter] = match;
  const name = chapterName(Number(chapter));
  return book === currentBook ? name : `${book}, ${name.toLowerCase()}`;
}

export interface VerseSection {
  heading?: string;
  numbers: number[];
}

/** Numéros de versets rangés sous les résumés du livre. */
export function numbersBySection(verses: Verse[]): VerseSection[] {
  const sections: VerseSection[] = [];
  for (const { n, heading } of verses) {
    if (heading || sections.length === 0) sections.push({ heading, numbers: [] });
    sections[sections.length - 1].numbers.push(n);
  }
  return sections;
}

export interface VerseRange {
  from: number;
  to: number;
}

/** Premier appui : un verset ; second : jusqu’à lui ; ensuite, un nouveau choix. */
export function extendRange(range: VerseRange | null, n: number): VerseRange {
  if (!range || range.from !== range.to) return { from: n, to: n };
  return { from: Math.min(range.from, n), to: Math.max(range.to, n) };
}

export function rangeLabel(book: string, chapter: number, { from, to }: VerseRange): string {
  return `${book} ${chapter}:${from}${to > from ? `-${to}` : ""}`;
}
