import type { AnnotatedVerse, Annotation, MarkColor, VerseId } from "./types";

export const MARK_COLORS: { id: MarkColor; name: string }[] = [
  { id: "yellow", name: "Mavo" },
  { id: "green", name: "Maitso" },
  { id: "blue", name: "Manga" },
  { id: "pink", name: "Mavokely" },
  { id: "violet", name: "Volomparasy" },
];

export type AnnotationFilter = "all" | "notes" | MarkColor;

export function colorName(color: MarkColor): string {
  return MARK_COLORS.find(({ id }) => id === color)!.name;
}

export function verseKey({ book, chapter, n }: VerseId): string {
  return `${book}:${chapter}:${n}`;
}

function matches({ color, note }: Annotation, filter: AnnotationFilter): boolean {
  if (filter === "all") return true;
  return filter === "notes" ? note !== undefined : color === filter;
}

export function filterAnnotations(
  verses: AnnotatedVerse[],
  filter: AnnotationFilter,
): AnnotatedVerse[] {
  return verses.filter((verse) => matches(verse, filter));
}

/** Seuls les filtres qui donnent un résultat sont proposés. */
export function availableFilters(verses: AnnotatedVerse[]): AnnotationFilter[] {
  const candidates: AnnotationFilter[] = [...MARK_COLORS.map(({ id }) => id), "notes"];
  return ["all", ...candidates.filter((f) => verses.some((verse) => matches(verse, f)))];
}

export function byBook(verses: AnnotatedVerse[]): { book: string; verses: AnnotatedVerse[] }[] {
  const groups: { book: string; verses: AnnotatedVerse[] }[] = [];
  for (const verse of verses) {
    const last = groups.at(-1);
    if (last?.book === verse.book_name) last.verses.push(verse);
    else groups.push({ book: verse.book_name, verses: [verse] });
  }
  return groups;
}

/** La note d’une sélection se pose sur son premier verset. */
export function noteTarget(verses: VerseId[]): VerseId | undefined {
  return verses
    .filter(({ book }) => book === verses[0].book)
    .sort((a, b) => a.chapter - b.chapter || a.n - b.n)[0];
}

export function sharedColor(annotations: (Annotation | undefined)[]): MarkColor | undefined {
  const [first, ...rest] = annotations.map((annotation) => annotation?.color);
  return rest.every((color) => color === first) ? first : undefined;
}
