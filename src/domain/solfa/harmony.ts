import { endOf, type Performance, type SungNote } from "./performance";

/** Un accord parfait à l’état fondamental, en demi-tons. */
export interface Triad {
  root: number;
  third: number;
}

const OCTAVE = 12;
const MAJOR_THIRD = 4;
const MINOR_THIRD = 3;
const FIFTH = 7;
/** La septième de dominante, comptée depuis la tonique : la quinte, la sensible, la seconde, la quarte. */
const LEADING_TONE = 11;
const FOURTH = 5;
const MINOR_SEVENTH = 10;
const DOMINANT = [FIFTH, LEADING_TONE, 2, FOURTH];
/** Une voix qui relie deux accords ne saute pas. */
const FARTHEST = 4;
/** Il faut trois voix pour faire entendre un accord. */
const LEAST_VOICES = 3;
/** Ce que coûte, en demi-tons, une faute d’écriture. */
const FAULTS = { missingLead: 8, missingSeventh: 4, doubled: 8, crossed: 8, parallel: 6 };
const ROUNDING = 1e-6;

export const pitchOf = (height: number) => ((height % OCTAVE) + OCTAVE) % OCTAVE;

/** Les notes qui sonnent ensemble à la fin ; `beat` : une voix peut finir un temps avant les autres. */
export function lastChord(performance: Performance, beat: number): SungNote[] {
  const { notes } = performance;
  const end = endOf(performance);
  const latest = new Map<string, number>();
  for (const { voice, start } of notes) latest.set(voice, Math.max(start, latest.get(voice) ?? 0));
  return notes.filter(
    ({ voice, start, length }) =>
      start === latest.get(voice) && start + length > end - beat - ROUNDING,
  );
}

/** L’accord parfait que font ces notes sur leur basse ; la quinte peut manquer, `more` peut s’y ajouter. */
export function triadOf(heights: number[], more: number[] = []): Triad | undefined {
  const low = Math.min(...heights);
  const above = new Set(heights.map((height) => pitchOf(height - low)));
  const third = [MAJOR_THIRD, MINOR_THIRD].find((it) => above.has(it));
  const isPure = [...above].every((it) => [0, third, FIFTH, ...more].includes(it));
  return third && isPure ? { root: pitchOf(low), third } : undefined;
}

/** Le chemin d’une voix par la sous-dominante, et retour ; `late` : la quarte se retarde sur la tonique. */
export interface Sway {
  away: number;
  home: number;
  late: boolean;
}

/** Rien pour une voix qui reste ; une septième mineure, écrite pour relancer le chant, descend enfin. */
export function swayOf(heights: number[]): (height: number) => Sway | undefined {
  const triad = triadOf(heights, [MINOR_SEVENTH]);
  if (!triad) return () => undefined;
  const { root, third } = triad;
  const sixth = FIFTH + third - 2;
  return (height) => {
    const degree = pitchOf(height - root);
    const base = height - degree;
    if (degree === third) return { away: base + FOURTH, home: height, late: true };
    if (degree === FIFTH) return { away: base + sixth, home: height, late: false };
    if (degree === MINOR_SEVENTH) return { away: base + sixth, home: base + FIFTH, late: false };
    return undefined;
  };
}

const isParallel = (from: [number, number], to: [number, number]) =>
  from[0] !== to[0] &&
  from[1] !== to[1] &&
  pitchOf(from[0] - from[1]) === pitchOf(to[0] - to[1]) &&
  [0, FIFTH].includes(pitchOf(to[0] - to[1]));

/** Les défauts d’un accord entre deux autres. */
function faultsOf(from: number[], chord: number[], to: number[], root: number): number {
  const degrees = chord.map((height) => pitchOf(height - root));
  const count = (degree: number) => degrees.filter((it) => it === degree).length;
  let cost = 0;
  if (!count(LEADING_TONE)) cost += FAULTS.missingLead;
  if (!count(FOURTH)) cost += FAULTS.missingSeventh;
  if (count(LEADING_TONE) > 1 || count(FOURTH) > 1) cost += FAULTS.doubled;
  chord.forEach((height, one) => {
    cost += Math.abs(height - from[one]) + Math.abs(to[one] - height);
    for (let other = one + 1; other < chord.length; other++) {
      if (from[one] > from[other] && height <= chord[other]) cost += FAULTS.crossed;
      const pairs = [from, chord, to].map((it): [number, number] => [it[one], it[other]]);
      if (isParallel(pairs[0], pairs[1]) || isParallel(pairs[1], pairs[2])) cost += FAULTS.parallel;
    }
  });
  return cost;
}

/** La septième de dominante qui mène d’un accord de tonique au suivant, voix par voix, de la plus haute à la basse. */
export function dominantBetween(from: number[], to: number[]): number[] | undefined {
  const [here, there] = [triadOf(from), triadOf(to)];
  if (from.length < LEAST_VOICES || !here || here.root !== there?.root) return undefined;
  const { root } = here;
  const low = Math.min(...from);
  const bass = low + (FIFTH - OCTAVE);
  const choices = from.map((height) =>
    height === low
      ? [bass, bass + OCTAVE]
      : Array.from({ length: 2 * FARTHEST + 1 }, (_, at) => height - FARTHEST + at).filter((it) =>
          DOMINANT.includes(pitchOf(it - root)),
        ),
  );
  let best: { cost: number; chord: number[] } | undefined;
  const search = (chord: number[]) => {
    if (chord.length === from.length) {
      const cost = faultsOf(from, chord, to, root);
      if (!best || cost < best.cost) best = { cost, chord };
      return;
    }
    for (const height of choices[chord.length]) search([...chord, height]);
  };
  search([]);
  return best?.chord;
}
