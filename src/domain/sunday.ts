import type { DayReadings, Entry, LectionaryYear, NamedReading } from "./types";

export const needsSeries = ({ groups }: DayReadings) => groups.length > 1;

/** Sans série choisie, seulement les lectures qui n’en dépendent pas. */
export function knownReadings(day: DayReadings, seriesKnown: boolean): NamedReading[] {
  const all = seriesKnown || !needsSeries(day);
  return day.readings.filter(({ in_series }) => all || !in_series);
}

/** Lectures du jour ; celles entre lesquelles on choisit restent ensemble. */
export function readingChoices(readings: NamedReading[]): NamedReading[][] {
  const choices: NamedReading[][] = [];
  for (const reading of readings) {
    const last = choices.at(-1);
    if (reading.alternative && last?.[0].alternative && last[0].kind === reading.kind)
      last.push(reading);
    else choices.push([reading]);
  }
  return choices;
}

/** Une référence par texte lu : « Lio. 2:33-40 na Lio. 2:25-32 » si l’un est à choisir. */
export const dayReferences = (readings: NamedReading[]): string[] => [
  ...new Set(
    readingChoices(readings).map((texts) => texts.map(({ reference }) => reference).join(" na ")),
  ),
];

/** Chants que l’Église associe aux lectures du jour, chacun une fois. */
export const hymnsOf = (readings: NamedReading[]): number[] => [
  ...new Set(readings.flatMap(({ hymns }) => hymns)),
];

export function byMonth(days: DayReadings[]): DayReadings[][] {
  const months: DayReadings[][] = [];
  for (const day of days) {
    const last = months.at(-1);
    if (last?.[0].celebration.date.month === day.celebration.date.month) last.push(day);
    else months.push([day]);
  }
  return months;
}

/** « 2026-2027 · Andiany III » */
export const yearLabel = ({ liturgical_year: year, cycle }: LectionaryYear) =>
  [`${year}-${year + 1}`, cycle].filter(Boolean).join(" · ");

export const hymnEntry = (hymn: number): Entry => ({ query: String(hymn), label: `Hira ${hymn}` });

function entriesOf({ reference, hymns, absent }: NamedReading): Entry[] {
  const text = absent ? [] : [{ query: reference, label: reference }];
  return [...text, ...hymns.map(hymnEntry)];
}

/** Tout le jour dans l’ordre de la page : chaque texte, puis ses chants. */
export const dayEntries = (readings: NamedReading[]): Entry[] => readings.flatMap(entriesOf);

/** Rang, dans la suite du jour, du texte n° `reading` ou de son chant n° `hymn`. */
export function dayPosition(readings: NamedReading[], reading: number, hymn?: number): number {
  const before = dayEntries(readings.slice(0, reading)).length;
  const text = readings[reading].absent ? 0 : 1;
  return before + (hymn === undefined ? 0 : hymn + text);
}
