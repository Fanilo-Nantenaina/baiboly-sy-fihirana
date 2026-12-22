import type { Entry, Reading, SundayReadings } from "./types";

export interface NamedReading {
  kind: string;
  reading: Reading;
}

export function readingsOf({ old_testament, epistle, gospels }: SundayReadings): NamedReading[] {
  return [
    ...(old_testament
      ? [{ kind: "Testamenta Taloha", reading: { reference: old_testament, hymns: [] } }]
      : []),
    ...(epistle ? [{ kind: "Epistily", reading: epistle }] : []),
    ...gospels.map((reading) => ({ kind: "Filazantsara", reading })),
  ];
}

export const hymnEntry = (hymn: number): Entry => ({ query: String(hymn), label: `Hira ${hymn}` });

/** Tout le jour dans l’ordre de la page : chaque texte, puis ses chants. */
export function dayEntries(readings: NamedReading[]): Entry[] {
  return readings.flatMap(({ reading }) => [
    { query: reading.reference, label: reading.reference },
    ...reading.hymns.map(hymnEntry),
  ]);
}

/** Rang, dans la suite du jour, du texte n° `reading` ou de son chant n° `hymn`. */
export function dayPosition(readings: NamedReading[], reading: number, hymn?: number): number {
  const before = readings
    .slice(0, reading)
    .reduce((count, { reading: { hymns } }) => count + 1 + hymns.length, 0);
  return before + (hymn === undefined ? 0 : hymn + 1);
}
