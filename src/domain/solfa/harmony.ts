import { endOf, type Performance, type SungNote } from "./performance";
import { pitchOf } from "./pitch";

/** Un accord parfait à l’état fondamental, en demi-tons. */
export interface Triad {
  root: number;
  third: number;
}

const MAJOR_THIRD = 4;
const MINOR_THIRD = 3;
const FIFTH = 7;
const FOURTH = 5;
const MINOR_SEVENTH = 10;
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
