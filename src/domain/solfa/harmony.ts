import { isParallel, resolves } from "./leading";
import { endOf, type Performance, type SungNote } from "./performance";
import { pitchOf } from "./pitch";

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
const FAULTS = { missingLead: 8, missingSeventh: 4, doubled: 8 };
const ROUNDING = 1e-6;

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
  /* Deux voix à l’octave ne montent pas ensemble : la plus grave descend dans l’accord, et revient avec l’autre. */
  const isDoubled = (height: number) =>
    heights.some((other) => other > height && pitchOf(other - height) === 0);
  return (height) => {
    const degree = pitchOf(height - root);
    const base = height - degree;
    if (degree === third)
      return { away: base + (isDoubled(height) ? 0 : FOURTH), home: height, late: true };
    if (degree === FIFTH)
      return { away: base + (isDoubled(height) ? FOURTH : sixth), home: height, late: false };
    if (degree === MINOR_SEVENTH) return { away: base + sixth, home: base + FIFTH, late: false };
    return undefined;
  };
}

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
  });
  return cost;
}

/** Les voix gardent leur ordre, et aucune paire ne fait de quintes ou d’octaves de suite. */
function isWellLed(from: number[], chord: number[], to: number[]): boolean {
  return chord.every((height, one) =>
    chord.slice(one + 1).every((below, gap) => {
      const other = one + 1 + gap;
      const order = Math.sign(from[one] - from[other]);
      const isKept = order ? Math.sign(height - below) === order : height >= below;
      const pairs = [from, chord, to].map((it): [number, number] => [it[one], it[other]]);
      return isKept && !isParallel(pairs[0], pairs[1]) && !isParallel(pairs[1], pairs[2]);
    }),
  );
}

/** La septième de dominante qui mène d’un accord de tonique au suivant, voix par voix, de la plus haute à la basse. */
export function dominantBetween(from: number[], to: number[]): number[] | undefined {
  const [here, there] = [triadOf(from), triadOf(to)];
  if (from.length < LEAST_VOICES || !here || here.root !== there?.root) return undefined;
  const { root } = here;
  const low = Math.min(...from);
  const lowest = from.lastIndexOf(low);
  const bass = low + (FIFTH - OCTAVE);
  /* La septième ne se prend que là où elle peut descendre. */
  const fits = (height: number, rank: number) => {
    const degree = pitchOf(height - root);
    return DOMINANT.includes(degree) && (degree !== FOURTH || resolves(height, to[rank]));
  };
  const choices = from.map((height, rank) =>
    rank === lowest
      ? [bass, bass + OCTAVE]
      : Array.from({ length: 2 * FARTHEST + 1 }, (_, at) => height - FARTHEST + at).filter((it) =>
          fits(it, rank),
        ),
  );
  let best: { cost: number; chord: number[] } | undefined;
  const search = (chord: number[]) => {
    if (chord.length === from.length) {
      if (!isWellLed(from, chord, to)) return;
      const cost = faultsOf(from, chord, to, root);
      if (!best || cost < best.cost) best = { cost, chord };
      return;
    }
    for (const height of choices[chord.length]) search([...chord, height]);
  };
  search([]);
  return best?.chord;
}
