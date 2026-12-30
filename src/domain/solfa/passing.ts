import { rubs } from "./chords";
import { pitchOf } from "./harmony";
import { cutAt, endsAt, isBefore, isSame, isUnder, noteAt, type Lines } from "./lines";
import type { SungNote } from "./performance";
import type { Voice } from "./score";

/** Où l’on est : la durée d’un temps, celle d’une note de passage, et le « do ». */
export interface Place {
  beat: number;
  unit: number;
  tonic: number;
}

const SCALE = [0, 2, 4, 5, 7, 9, 11];
const OCTAVE = 12;
/** Une note plus courte ne porte pas d’ornement. */
const LEAST_BEATS = 2;
const THIRD = 4;
/** Seule la basse comble une quarte ou une quinte, par ses deux dernières marches. */
const FIFTH = 7;
const STEPS_OF_BASS = 2;
const LEVELS = [0.75];
/** Deux voix ne passent ensemble qu’à la tierce ou à la sixte. */
const TOGETHER = [3, 4, 8, 9];

const isInScale = (height: number, tonic: number) => SCALE.includes(pitchOf(height - tonic));

/** Les marches qui mènent d’une note à la suivante ; une note qui se répète touche sa voisine du dessous. */
function wayOf(from: number, to: number, isBass: boolean, tonic: number): number[] {
  const size = Math.abs(to - from);
  if (!size)
    return isBass ? [] : [from - 1, from - 2].filter((it) => isInScale(it, tonic)).slice(0, 1);
  if (size < 3 || size > (isBass ? FIFTH : THIRD)) return [];
  const sign = Math.sign(to - from);
  const between = Array.from({ length: size - 1 }, (_, at) => from + sign * (at + 1));
  return between.filter((it) => isInScale(it, tonic)).slice(size > THIRD ? -STEPS_OF_BASS : -1);
}

/** Une note de passage ne frotte ni la mélodie ni ses voisines ; loin sous elles, la basse peut le faire. */
function fits(lines: Lines, voice: Voice, height: number, at: number): boolean {
  const voices = [...lines.keys()];
  const own = voices.indexOf(voice);
  return voices.every((other, rank) => {
    if (rank === own) return true;
    const note = noteAt(lines.get(other)!, at);
    if (!note) return true;
    if (rank < own ? note.height <= height : note.height >= height) return false;
    if (note.added && !TOGETHER.includes(pitchOf(Math.abs(note.height - height)))) return false;
    const isFar = isUnder(other) && own === voices.length - 1 && note.height - height > OCTAVE;
    return isFar || !rubs(note.height, height);
  });
}

/** Les tenues d’une voix, menées par degrés à la note suivante. */
export function passThrough(lines: Lines, voice: Voice, placeAt: (at: number) => Place): Lines {
  const voices = [...lines.keys()];
  const isBass = voice === voices[voices.length - 1];
  const melody = lines.get("S") ?? lines.get(voices[0])!;
  const line = lines.get(voice)!;
  const own = line.flatMap((note, rank): SungNote[] => {
    const next = line[rank + 1];
    if (!next || note.added || note.settled || !isSame(endsAt(note), next.start)) return [note];
    const { beat, unit, tonic } = placeAt(next.start - 1e-3);
    if (isBefore(note.length, LEAST_BEATS * beat)) return [note];
    const way = wayOf(note.height, next.height, isBass, tonic);
    const start = next.start - way.length * unit;
    const isRepeated = note.height === next.height;
    const sung = noteAt(melody, start);
    /* La note écrite s’entend toujours avant celles qui la prolongent. */
    if (!way.length || !sung || !isBefore(note.start, start)) return [note];
    if (isRepeated && isSame(sung.start, start)) return [note];
    const isClear = (height: number, at: number) =>
      [at, at + unit / 2].every((moment) => fits(lines, voice, height, moment));
    if (!way.every((height, at) => isClear(height, start + at * unit))) return [note];
    return [
      cutAt(note, start),
      ...way.map((height, at) => ({
        voice,
        height,
        start: start + at * unit,
        length: unit,
        levels: LEVELS,
        bound: true,
        added: true,
      })),
    ];
  });
  return new Map(lines).set(voice, own);
}
