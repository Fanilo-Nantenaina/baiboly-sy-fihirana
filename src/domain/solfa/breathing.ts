import { isInSix, sizesOf } from "./metre";
import { pacesOf } from "./pace";
import type { Performance, SungNote } from "./performance";
import { isVoice, VOICES, type Tune, type Voice } from "./score";
import { isSung, staffOf, type StaffRow } from "./underlay";

/** Ce que des voix chantent ensemble sur un temps. */
interface Words {
  voices: Voice[];
  text: string;
}

/** En secondes, et en part de la note qui la donne : la reprise de souffle. */
const BREATH = 0.22;
const MOST_OF_NOTE = 0.35;
/** En temps, depuis le souffle d’avant : une virgule ne hache pas une phrase courte. */
const LEAST_BEFORE_COMMA = 4;
const LEAST_BEFORE_STOP = 2;
/** Une mesure en six écrit des temps plus courts. */
const LONGER_IN_SIX = 1.5;
const CLOSED = /([,;:.!?»…])\s*$/u;
const INSIDE = /([,;:.!?»…])[\s\p{Z}]+(?=[^,;:.!?»…]*\p{L}[^,;:.!?»…]*$)/u;
const NEAR = 1e-3;

/** Chaque ligne qui se chante, et les voix écrites juste au-dessus d’elle. */
function linesOf(rows: StaffRow[], turn: number[]) {
  const lines: { line: number; voices: Voice[] }[] = [];
  let voices: Voice[] = [];
  rows.forEach((row, line) => {
    if (isVoice(row)) voices = isVoice(rows[line - 1]) ? [...voices, row] : [row];
    else if (isSung(row, turn)) lines.push({ line, voices });
  });
  return lines;
}

/** Les paroles de ces strophes, temps par temps. */
const wordsOf = (tune: Tune, turn: number[]): Words[][] =>
  staffOf(tune, turn).flatMap(({ rows, bars }) => {
    const lines = linesOf(rows, turn);
    return bars.flatMap((bar) =>
      Array.from({ length: bar.beats.length }, (_, beat) =>
        lines.map(({ line, voices }) => ({ voices, text: bar.lines[line][beat] })),
      ),
    );
  });

const syllablesIn = (text: string) => text.split(/[\s\p{Z}-]+/u).filter((it) => /\p{L}/u.test(it));

/** Les instants où une voix reprend son souffle. */
function breathsOf(
  words: Words[][],
  { steps }: Performance,
  notes: SungNote[],
  voice: Voice,
  scale: number,
): number[] {
  const breaths: number[] = [];
  let waiting: string | undefined;
  let last = steps[0].at;
  const breathe = (sign: string, at: number, beat: number) => {
    const least = sign === "," ? LEAST_BEFORE_COMMA : LEAST_BEFORE_STOP;
    if (at - last < least * scale * beat - NEAR) return;
    breaths.push(at);
    last = at;
  };
  for (const { at, beat, length } of steps) {
    const text = words[beat]?.find(({ voices, text }) => text && voices.includes(voice))?.text;
    if (!text) continue;
    const attacks = notes
      .filter(({ start }) => start > at - NEAR && start < at + length - NEAR)
      .map(({ start }) => start);
    if (waiting && attacks.length) breathe(waiting, attacks[0], length);
    const inside = INSIDE.exec(text);
    if (inside) {
      const later = syllablesIn(text.slice(inside.index + inside[0].length)).length;
      if (later < attacks.length) breathe(inside[1], attacks[attacks.length - later], length);
    }
    waiting = CLOSED.exec(text)?.[1];
  }
  return breaths;
}

/** Le même passage, où les voix reprennent leur souffle à la ponctuation ; la plus grave tient, rien ne se tait. */
export function breathing(tune: Tune, performance: Performance, turn: number[]): Performance {
  const words = wordsOf(tune, turn);
  const second = pacesOf(tune)[0] / 60;
  const scale = isInSix(sizesOf(tune)[0]) ? LONGER_IN_SIX : 1;
  const shortened = new Map<SungNote, number>();
  const sounding = (at: number) =>
    performance.notes.filter((it) => it.start < at - NEAR && it.start + it.length > at - NEAR);
  for (const voice of VOICES) {
    const own = performance.notes
      .filter((note) => note.voice === voice)
      .sort((one, other) => one.start - other.start);
    if (!own.length) continue;
    const written = own.filter((note) => !note.added);
    for (const at of breathsOf(words, performance, written, voice, scale)) {
      const lowest = Math.max(...sounding(at).map((note) => VOICES.indexOf(note.voice)));
      if (VOICES.indexOf(voice) === lowest) continue;
      for (const note of own)
        if (Math.abs(note.start + note.length - at) < NEAR)
          shortened.set(note, note.length - Math.min(BREATH * second, note.length * MOST_OF_NOTE));
    }
  }
  return {
    ...performance,
    notes: performance.notes.map((note) =>
      shortened.has(note) ? { ...note, length: shortened.get(note)!, bound: true } : note,
    ),
  };
}
