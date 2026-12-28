import type { CycleYear, LectionaryYear } from "../../domain/types";
import type { Words } from "./catalogs";

type SundayWords = Words["sunday"];

/** « Andiany III », « Taona A » */
export const cycleName = (cycle: CycleYear, words: SundayWords): string =>
  "series" in cycle ? words.series([cycle.series]) : words.yearLetter(cycle.letter);

/** « 2026-2027 · Andiany III » */
export function yearName({ liturgical_year: year, cycle }: LectionaryYear, words: SundayWords) {
  const years = `${year}-${year + 1}`;
  return cycle ? `${years} · ${cycleName(cycle, words)}` : years;
}
