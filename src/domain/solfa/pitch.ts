const DEGREES: Record<string, number> = { d: 0, r: 2, m: 4, f: 5, s: 7, l: 9, t: 11 };
const TONES = ["C", "D♭", "D", "E♭", "E", "F", "G♭", "G", "A♭", "A", "B♭", "B"];
const NATURALS: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export const OCTAVE = 12;
/** « do » se place entre ce do du milieu du clavier et le si au-dessus. */
const MIDDLE_C = 60;
const CONCERT_A = { note: 69, hertz: 440 };

/** Demi-tons au-dessus du « do » de la tonalité ; « i » hausse la note, « a » et « e » l’abaissent. */
export function heightOf(name: string, octave: number): number {
  const altered = name[1] === "i" ? 1 : name[1] ? -1 : 0;
  return DEGREES[name[0]] + altered + octave * OCTAVE;
}

/** Rang de la tonalité dans l’octave : « Bb » vaut 10. */
export function toneOf(key: string): number {
  const altered = key[1] === "#" ? 1 : key[1] === "b" ? -1 : 0;
  return ((NATURALS[key[0]] ?? 0) + altered + OCTAVE) % OCTAVE;
}

export const toneName = (tone: number) => TONES[((tone % OCTAVE) + OCTAVE) % OCTAVE];

/** Hertz d’une note, écrite à la hauteur où elle se chante. */
export const frequencyOf = (tone: number, height: number) =>
  CONCERT_A.hertz * 2 ** ((MIDDLE_C + tone + height - CONCERT_A.note) / OCTAVE);

export const LOWER_VOICES_DROP = -OCTAVE;

/** Le rang d’une note dans l’octave. */
export const pitchOf = (height: number) => ((height % OCTAVE) + OCTAVE) % OCTAVE;

const SCALE = [0, 2, 4, 5, 7, 9, 11];

/** Une note de la gamme de ce « do ». */
export const isInScale = (height: number, tonic: number) => SCALE.includes(pitchOf(height - tonic));
