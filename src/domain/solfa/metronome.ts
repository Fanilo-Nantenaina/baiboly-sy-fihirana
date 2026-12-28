import { sizesOf } from "./metre";
import type { Tune } from "./score";

/** Le temps qui ouvre la mesure, celui qui la partage, et les autres. */
export type Accent = "strong" | "middle" | "weak";

interface Measure {
  /** Rang de son premier temps écrit : une levée n’écrit que la fin de la sienne. */
  offset: number;
  accents: Accent[];
  /** Les temps qu’elle peut encore recevoir. */
  room: number;
}

/** Un temps écrit, à sa place dans sa mesure. */
export interface Place {
  accent: Accent;
  rank: number;
  /** Ce qui se compte avant lui : la mesure entière. */
  whole: Accent[];
}

/** Un seul battement ne donne pas l’allure. */
const LEAST_COUNTED = 2;

const accentOf = (sign: string): Accent => (sign === "|" ? "middle" : "weak");

/** Les accents d’une mesure entière, lus sur la première que l’air écrit d’un seul tenant. */
function modelOf({ groups }: Tune, size: number): Accent[] | undefined {
  const whole = groups
    .flatMap(({ bars }) => bars)
    .find(({ beats }) => beats.length === size && beats.startsWith(" "));
  return whole && [...whole.beats].map((sign, rank) => (rank ? accentOf(sign) : "strong"));
}

/** Chaque temps écrit dans sa mesure, qu’une double barre peut couper en deux. */
export function placesOf(tune: Tune): Place[] {
  const sizes = sizesOf(tune);
  let current: Measure | undefined;
  const written = tune.groups.flatMap((group, index) => {
    const size = sizes[index];
    const model = modelOf(tune, size);
    return group.bars.flatMap(({ beats }, bar) => {
      const changes = bar === 0 && group.time !== undefined;
      const opens = !current || changes || beats.length > current.room;
      if (opens) {
        const isPickup = beats.length < size && (!current || !beats.startsWith(" "));
        const offset = isPickup ? size - beats.length : 0;
        current = { offset, accents: [], room: size - offset };
      }
      const measure = current!;
      return [...beats].map((sign) => {
        const rank = measure.offset + measure.accents.length;
        const inside = sign === " " ? (model?.[rank] ?? "middle") : accentOf(sign);
        const accent = rank ? inside : "strong";
        measure.accents.push(accent);
        measure.room--;
        return { accent, rank, measure, model };
      });
    });
  });
  return written.map(({ accent, rank, measure, model }) => {
    const missing = Array.from({ length: measure.offset }, (_, at): Accent =>
      at ? "weak" : "strong",
    );
    const whole = measure.offset ? (model ?? [...missing, ...measure.accents]) : measure.accents;
    return { accent, rank, whole };
  });
}

/** Les battements comptés avant de partir de ce temps : une mesure, ou ce qui précède la levée. */
export const countIn = ({ rank, whole }: Place): Accent[] =>
  rank >= LEAST_COUNTED ? whole.slice(0, rank) : [...whole, ...whole.slice(0, rank)];
