/** La conduite des voix d’un accord au suivant : ce qu’aucune note ajoutée n’enfreint. */
import type { Chord } from "./chords";
import { pitchOf } from "./pitch";

const FIFTH = 7;
/** Un ton : le pas d’une voix qui marche. */
const STEP = 2;
/** Chaque note altérée, et le degré de la gamme qu’elle déplace : « fe » et « fa », « ta » et « ti ». */
const NATURALS: Partial<Record<number, number>> = { 1: 0, 3: 4, 6: 5, 8: 7, 10: 11 };

/** L’écart de deux notes, de la plus grave à la plus haute, à l’octave près. */
const gapOf = ([one, other]: [number, number]) => pitchOf(Math.abs(one - other));

/** Deux voix qui vont dans le même sens en gardant la quinte ou l’octave. */
export const isParallel = (from: [number, number], to: [number, number]) =>
  (to[0] - from[0]) * (to[1] - from[1]) > 0 &&
  gapOf(from) === gapOf(to) &&
  [0, FIFTH].includes(gapOf(to));

/** Une note altérée dans une voix et son degré naturel dans une autre, ensemble ou l’une après l’autre. */
export function isFalseRelation(one: number, other: number, tonic: number): boolean {
  const [mine, theirs] = [pitchOf(one - tonic), pitchOf(other - tonic)];
  return NATURALS[mine] === theirs || NATURALS[theirs] === mine;
}

/** D’un accord au suivant, deux voix se contredisent : l’une altère le degré que l’autre vient de chanter. Rien de tel quand l’une d’elles fait elle-même le demi-ton. */
export function crosses(from: [number, number], to: [number, number], tonic: number): boolean {
  const isCarried = [from, to].some(([one, other]) => pitchOf(one - other) === 0);
  return (
    !isCarried && (isFalseRelation(from[0], to[1], tonic) || isFalseRelation(from[1], to[0], tonic))
  );
}

/** Aucune voix menée ne fait de fausse relation, ni de quintes ou d’octaves de suite, avec une autre. */
export function leadsWell(
  from: number[],
  to: number[],
  isLed: (rank: number) => boolean,
  tonic: number,
): boolean {
  return from.every((height, rank) =>
    from.slice(0, rank).every((other, mate) => {
      if (!(isLed(rank) || isLed(mate))) return true;
      const pairs: [number, number][] = [
        [height, other],
        [to[rank], to[mate]],
      ];
      return !crosses(pairs[0], pairs[1], tonic) && !isParallel(pairs[0], pairs[1]);
    }),
  );
}

/** Un accord parfait ne tient pas sur sa quinte : la basse n’y vient qu’en passant, par degrés et sans rebrousser chemin. */
export function restsOnFifth(
  chord: Chord | undefined,
  before: number,
  bass: number,
  after: number,
) {
  if (chord?.tones.length !== 3 || pitchOf(bass - chord.root) !== chord.tones[2]) return false;
  const [into, out] = [bass - before, after - bass];
  const passes = Math.abs(into) <= STEP && Math.abs(out) <= STEP && into * out > 0;
  return into !== 0 && !passes;
}

/** La septième d’un accord descend d’un degré. */
export const resolves = (seventh: number, next: number) => [1, 2].includes(seventh - next);
