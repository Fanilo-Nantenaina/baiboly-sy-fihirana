import type { LiturgySection, Occasion } from "./types";

export const isSaid = (section: LiturgySection, occasion: Occasion | null) =>
  !section.occasion || section.occasion === occasion;

/** Premier et dernier numéros des parties passées sous silence, « 15 » et « 20 ». */
export function skippedNumbers(
  sections: LiturgySection[],
  occasion: Occasion,
): [string, string] | null {
  const numbers = sections
    .filter((section) => !isSaid(section, occasion))
    .flatMap(({ title }) => /^\d+/.exec(title)?.[0] ?? []);
  return numbers.length > 0 ? [numbers[0], numbers[numbers.length - 1]] : null;
}
