import { pitchOf } from "./harmony";

/** Un accord : sa fondamentale, et ses notes comptées depuis elle. */
export interface Chord {
  root: number;
  tones: readonly number[];
}

export const MAJOR = [0, 4, 7];
export const MINOR = [0, 3, 7];
export const DOMINANT_SEVENTH = [0, 4, 7, 10];
export const MINOR_SEVENTH = [0, 3, 7, 10];
const KINDS = [MAJOR, MINOR, DOMINANT_SEVENTH, MINOR_SEVENTH];
/** Une fondamentale et sa quinte ne disent pas l’accord. */
const LEAST_TONES = 3;

export const isIn = ({ root, tones }: Chord, height: number) =>
  tones.includes(pitchOf(height - root));

/** L’accord que font ces notes, quel que soit son renversement. */
export function chordOf(heights: number[]): Chord | undefined {
  const pitches = [...new Set(heights.map(pitchOf))];
  if (pitches.length < LEAST_TONES) return undefined;
  for (const tones of KINDS)
    for (const root of pitches) {
      const chord = { root, tones };
      if (pitches.every((pitch) => isIn(chord, pitch))) return chord;
    }
  return undefined;
}

/** Deux notes à un demi-ton l’une de l’autre, à l’octave près. */
export const rubs = (one: number, other: number) => [1, 11].includes(pitchOf(one - other));
