import type { LiturgySection, Occasion, Profile, Voice } from "./types";

export type Voices = NonNullable<Profile["liturgy"]>;

export const voiceNames = ({ pastor, assembly, all, leader }: Voices): Record<Voice, string> => ({
  rubric: "",
  pastor,
  assembly,
  all,
  leader,
  hymn: "Hira",
  prayer: "Vavaka",
});

export const isSaid = (section: LiturgySection, occasion: Occasion | null) =>
  !section.occasion || section.occasion === occasion;

/** La liturgie attend de savoir si la Sainte-Cène a lieu. */
export const asksOccasion = (sections: LiturgySection[]) =>
  sections.some((section) => section.occasion);

/** Parties dites ; aucune tant que l’occasion attendue n’est pas connue. */
export function saidSections<S extends LiturgySection>(
  sections: S[],
  occasion: Occasion | null,
): S[] {
  if (asksOccasion(sections) && !occasion) return [];
  return sections.filter((section) => isSaid(section, occasion));
}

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
