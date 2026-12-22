import type { DayReadings, Entry, NamedReading } from "./types";

export const needsSeries = ({ groups }: DayReadings) => groups.length > 1;

/** Sans série choisie, seulement les lectures qui n’en dépendent pas. */
export function knownReadings(day: DayReadings, seriesKnown: boolean): NamedReading[] {
  const all = seriesKnown || !needsSeries(day);
  return day.readings.filter(({ in_series }) => all || !in_series);
}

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
