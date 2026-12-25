import type { Entry, LiturgySection, LiturgySlot, NamedReading, Sunday } from "./types";
import { hymnEntry } from "./sunday";

export interface OrderedSection extends LiturgySection {
  id: number;
}

/** Chant choisi pour chaque place, désignée par `slotId`. */
export type HymnChoices = Record<string, string>;

export const ordered = (sections: LiturgySection[]): OrderedSection[] =>
  sections.map((section, id) => ({ ...section, id }));

export const slotId = (section: number, slot: number) => `${section}.${slot}`;

export const isSung = ({ readings }: LiturgySlot) => !readings;

/** Ordre d’un culte dont l’app n’a pas la liturgie : les chants, puis les lectures. */
export function plainOrder(readings: NamedReading[], choices: HymnChoices): OrderedSection[] {
  const last = Object.keys(choices).map((id) => Number(id.split(".")[1]));
  const places = Math.max(-1, ...last) + 2;
  const texts = [{ at: 0, readings: readings.map(({ kind }) => kind) }];
  return ordered([
    { title: "Hira", steps: [], slots: Array.from({ length: places }, () => ({ at: 0 })) },
    { title: "Vakiteny", steps: [], slots: texts },
  ]);
}

export function hymnSlots(sections: OrderedSection[]): string[] {
  return sections.flatMap(({ id, slots = [] }) =>
    slots.flatMap((slot, position) => (isSung(slot) ? [slotId(id, position)] : [])),
  );
}

/** Pose des chants à partir de `from`, dans l’ordre du culte ; les derniers en trop sont laissés. */
export function fill(
  slots: string[],
  choices: HymnChoices,
  from: string,
  hymns: string[],
): HymnChoices {
  const start = Math.max(0, slots.indexOf(from));
  const placed = slots.slice(start, start + hymns.length);
  return { ...choices, ...Object.fromEntries(placed.map((slot, i) => [slot, hymns[i]])) };
}

export const readingsOf = ({ readings = [] }: LiturgySlot, day: NamedReading[]) =>
  day.filter(({ kind }) => readings.includes(kind));

/** Chants que l’Église donne au jour, sinon ceux que l’app propose. */
export function dayHymns({ readings, proposed }: Sunday): Entry[] {
  const published = readings.flatMap(({ hymns }) => hymns.map(hymnEntry));
  const all = [...published, ...proposed.flat()];
  return all.filter(({ query }, i) => all.findIndex((other) => other.query === query) === i);
}
