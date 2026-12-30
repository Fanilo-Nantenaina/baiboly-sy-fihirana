import { isInSix, sizesOf } from "./metre";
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

/** Un temps fort écrit au milieu d’une mesure en ouvre une autre : la fiche a oublié la barre. */
const piecesOf = (beats: string) => beats.match(/.[^ ]*/g) ?? [];

/** Les accents d’une mesure entière, lus sur la première que l’air écrit d’un seul tenant. */
function modelOf({ groups }: Tune, size: number): Accent[] | undefined {
  const whole = groups
    .flatMap(({ bars }) => bars)
    .find(({ beats }) => beats.length === size && beats.lastIndexOf(" ") === 0);
  return whole && [...whole.beats].map((sign, rank) => (rank ? accentOf(sign) : "strong"));
}

/** Chaque temps écrit dans sa mesure, qu’une double barre peut couper en deux. */
export function placesOf(tune: Tune): Place[] {
  const sizes = sizesOf(tune);
  let current: Measure | undefined;
  const written = tune.groups.flatMap((group, index) => {
    const size = sizes[index];
    const model = modelOf(tune, size);
    return group.bars.flatMap(({ beats }, bar) =>
      piecesOf(beats).flatMap((piece, part) => {
        // Un passage qui change de mesure commence, comme l’air, par une levée s’il n’écrit pas la sienne entière.
        const leads = !current || (bar === 0 && part === 0 && group.time !== undefined);
        if (leads || part > 0 || piece.length > current!.room) {
          const isPickup = piece.length < size && (leads || !piece.startsWith(" "));
          const offset = isPickup ? size - piece.length : 0;
          current = { offset, accents: [], room: size - offset };
        }
        const measure = current!;
        return [...piece].map((sign) => {
          const rank = measure.offset + measure.accents.length;
          const inside = sign === " " ? (model?.[rank] ?? "middle") : accentOf(sign);
          const accent = rank ? inside : "strong";
          measure.accents.push(accent);
          measure.room--;
          return { accent, rank, measure, model };
        });
      }),
    );
  });
  return written.map(({ accent, rank, measure, model }) => {
    const missing = Array.from({ length: measure.offset }, (_, at): Accent =>
      at ? "weak" : "strong",
    );
    const whole = measure.offset ? (model ?? [...missing, ...measure.accents]) : measure.accents;
    return { accent, rank, whole };
  });
}

const STRENGTHS: Record<Accent, number> = { strong: 3, middle: 2, weak: 1 };
/** Dans une mesure en six, le deuxième temps de chaque groupe pèse moins que le troisième, qui mène au suivant. */
const INSIDE_A_GROUP = 0.5;

/** Le poids d’un temps dans sa mesure : une harmonie ne s’installe pas sur un temps pour en enjamber un plus lourd. */
export const strengthOf = ({ accent, rank, whole }: Place) =>
  accent === "weak" && isInSix(whole.length) && rank % 3 === 1 ? INSIDE_A_GROUP : STRENGTHS[accent];

/** Un temps qui porte un appui : le premier de la mesure, ou celui qui la partage. */
export const isAccented = ({ accent }: Place) => accent !== "weak";

/** Les battements comptés avant de partir de ce temps : une mesure, ou ce qui précède la levée. */
export const countIn = ({ rank, whole }: Place): Accent[] =>
  rank >= LEAST_COUNTED ? whole.slice(0, rank) : [...whole, ...whole.slice(0, rank)];
