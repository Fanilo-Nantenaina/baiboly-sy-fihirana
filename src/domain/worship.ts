import type { HymnTheme, LiturgySection, LiturgySlot, NamedReading } from "./types";

export interface OrderedSection extends LiturgySection {
  id: number;
}

/** Chant choisi pour chaque place, désignée par `slotId`. */
export type HymnChoices = Record<string, string>;

export const ordered = (sections: LiturgySection[]): OrderedSection[] =>
  sections.map((section, id) => ({ ...section, id }));

export const slotId = (section: number, slot: number) => `${section}.${slot}`;

export const isSung = ({ readings, prayer }: LiturgySlot) => !readings && !prayer;

/** Ordre d’un culte dont l’app n’a pas la liturgie : les chants, puis les lectures. */
export function plainOrder(
  readings: NamedReading[],
  choices: HymnChoices,
  titles: { hymns: string; readings: string },
): OrderedSection[] {
  const last = Object.keys(choices).map((id) => Number(id.split(".")[1]));
  const places = Math.max(-1, ...last) + 2;
  const texts = [{ at: 0, readings: readings.map(({ kind }) => kind) }];
  return ordered([
    { title: titles.hymns, steps: [], slots: Array.from({ length: places }, () => ({ at: 0 })) },
    { title: titles.readings, steps: [], slots: texts },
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

/** Thèmes à proposer à une place, dans l’ordre où elle les nomme. */
export function themesAt({ themes = [] }: LiturgySlot, all: HymnTheme[]): HymnTheme[] {
  const named = themes.flatMap((id) => all.find((theme) => theme.id === id) ?? []);
  return named.filter(({ entries }) => entries.length > 0);
}
