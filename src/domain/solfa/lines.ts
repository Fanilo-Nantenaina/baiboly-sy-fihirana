import type { Performance, SungNote } from "./performance";
import { VOICES, type Voice } from "./score";

const ROUNDING = 1e-6;

/** Les notes de chaque voix, de la plus haute à la plus grave. */
export type Lines = Map<Voice, SungNote[]>;

export const endsAt = ({ start, length }: SungNote) => start + length;

/** Une voix qui se divise ne se suit pas : elle reste telle qu’écrite. */
export function linesOf({ notes }: Performance): Lines {
  const lines: Lines = new Map();
  const sorted = [...notes].sort((one, other) => one.start - other.start);
  for (const voice of VOICES) {
    const own = sorted.filter((note) => note.voice === voice);
    if (own.length) lines.set(voice, own);
  }
  for (const [voice, own] of lines)
    if (own.some((note, rank) => rank && note.start < endsAt(own[rank - 1]) - ROUNDING))
      lines.delete(voice);
  return lines;
}

/** Le rang de la dernière note commencée à cet instant ; -1 avant la première. */
function rankAt(line: SungNote[], at: number): number {
  let [low, high] = [-1, line.length - 1];
  while (low < high) {
    const middle = Math.ceil((low + high) / 2);
    if (line[middle].start <= at + ROUNDING) low = middle;
    else high = middle - 1;
  }
  return low;
}

/** La note qu’une voix tient à cet instant. */
export function noteAt(line: SungNote[], at: number): SungNote | undefined {
  const note = line.at(rankAt(line, at));
  return note && note.start <= at + ROUNDING && endsAt(note) > at + ROUNDING ? note : undefined;
}

/** Une voix entre-t-elle entre ces deux instants, bornes exclues ? */
export function entersWithin(line: SungNote[], from: number, to: number): boolean {
  const next = line.at(rankAt(line, from) + 1);
  return !!next && next.start > from + ROUNDING && next.start < to - ROUNDING;
}

/** Les voix qui accompagnent : la mélodie et le déchant ne s’ornent pas. */
export const isUnder = (voice: Voice) => voice !== "S" && voice !== "D";

export const isBefore = (one: number, other: number) => one < other - ROUNDING;
export const isSame = (one: number, other: number) => Math.abs(one - other) < ROUNDING;

/** Une voix qui se divise garde ses notes écrites : aucune note ajoutée ne passe de l’autre côté. */
export const staysBeside = (divided: SungNote[], voice: Voice, height: number, at: number) =>
  divided.every((note) => {
    if (isBefore(at, note.start) || !isBefore(at, endsAt(note))) return true;
    const isHigher = VOICES.indexOf(note.voice) < VOICES.indexOf(voice);
    return isHigher ? note.height > height : note.height < height;
  });

/** La même note, arrêtée à `until`. */
export const cutAt = (note: SungNote, until: number): SungNote => ({
  ...note,
  length: until - note.start,
});
