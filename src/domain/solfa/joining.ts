import { dominantBetween, lastChord, swayOf } from "./harmony";
import { isInSix, sizeAt, spanOf } from "./metre";
import { placesOf } from "./metronome";
import { parting } from "./shaping";
import { pacesOf } from "./pace";
import type { Performance, Step, SungNote } from "./performance";
import type { Tune } from "./score";

/** En secondes : combien tenir le dernier accord selon sa durée écrite. */
interface Hold {
  least: number;
  /** Jusque-là il garde sa valeur ; plus long, il en rend `given` à la suite. */
  kept: number;
  given: number;
}
const BEFORE_VERSE: Hold = { least: 1.6, kept: 2.2, given: 0.5 };
const BEFORE_MUSIC: Hold = { least: 1.2, kept: 1.5, given: 1 };
const MOST_HOLD = 3;
/** En secondes : ce qui sépare l’accord de la strophe qui entre ; la traîne de l’accord y meurt. */
const LEAST_PAUSE = 0.45;
const MOST_PAUSE = 0.65;
const TRAIL = 0.2;
/** Une fraction de temps qui n’en vaut pas un de plus. */
const NEGLIGIBLE = 0.15;
/** Le dernier accord s’adoucit pendant qu’on le tient. */
const HELD_LEVELS = [1, 0.85, 0.7];
const LED_LEVELS = [0.7, 0.75];
/** En secondes : plus bref, l’accord qui mène à la musique ne s’entend pas, et prend un appui entier. */
const LEAST_LEAD = 0.4;
/** En secondes, l’« Amen » sans paroles qui finit un chant : une demi-mesure suffit si elle est lente ; puis l’accord final. */
const LONG_SWAY = 2.6;
const FINAL_CHORD = 3.6;
const LONGEST_DELAY = 1.3;
const LEAST_DELAY = 1;
/** En secondes : plus court, un chant est une réponse, et le culte continue aussitôt. */
const LEAST_SONG = 24;

interface Ending {
  chord: SungNote[];
  /** La durée d’un temps, et la mesure où le passage finit. */
  beat: number;
  size: number;
  /** Le rang du dernier temps dans sa mesure. */
  rank: number;
}

function endingOf(tune: Tune, performance: Performance): Ending {
  const { beat: at, length: beat } = performance.steps[performance.steps.length - 1];
  const { rank } = placesOf(tune)[at];
  return { chord: lastChord(performance, beat), beat, size: sizeAt(tune, at), rank };
}

/** Les temps battent encore sur le dernier de la partition, jusqu’à `until`. */
function beating({ steps, length }: Performance, beat: number, until: number): Step[] {
  const { beat: last } = steps[steps.length - 1];
  const more = Math.round((until - length) / beat);
  return [
    ...steps.filter(({ at }) => at < until - NEGLIGIBLE * beat),
    ...Array.from({ length: Math.max(0, more) }, (_, at) => ({
      at: length + at * beat,
      beat: last,
      length: beat,
    })),
  ];
}

const lasting = (note: SungNote, until: number): SungNote => ({
  ...note,
  length: until - note.start,
  bound: true,
});

const holdOf = (written: number, { least, kept, given }: Hold) =>
  Math.min(MOST_HOLD, Math.max(least, Math.min(written, kept), written - given));

/** Le premier temps, à partir de cet instant, où la suite retombe à sa place dans la mesure : la pulsation continue, et la mesure aussi. */
function beatFrom(at: number, { length }: Performance, ending: Ending, entry: number): number {
  const { beat, size, rank } = ending;
  const span = spanOf(size);
  const least = Math.ceil((at - length) / beat - NEGLIGIBLE);
  const late = (((entry - rank - 1 - least) % span) + span) % span;
  return length + (least + late) * beat;
}

/** Les temps que dure l’accord qui mène à la musique : un seul, ou un appui entier s’il passerait trop vite. */
const leadOf = ({ beat, size }: Ending, second: number) =>
  beat / second >= LEAST_LEAD ? 1 : isInSix(size) ? 3 : 2;

/** La note par où chaque voix du dernier accord reprend. */
const entriesOf = (chord: SungNote[], { notes }: Performance) =>
  chord.map(({ voice, height }) => notes.find((note) => note.voice === voice)?.height ?? height);

/** Le même passage, son dernier accord mené jusqu’à `until`. */
function held(performance: Performance, { chord, beat }: Ending, until: number, end: number) {
  const notes = performance.notes.map((note) =>
    chord.includes(note)
      ? lasting(note, until)
      : { ...note, length: Math.min(note.length, until - note.start) },
  );
  return { notes, steps: beating(performance, beat, end), length: end };
}

/** Le même passage, et ce qui le sépare du suivant : une respiration avant une strophe, un accord qui mène à la musique. */
export function joined(
  tune: Tune,
  performance: Performance,
  next: Performance,
  isSung: boolean,
): Performance {
  const ending = endingOf(tune, performance);
  const { chord, beat } = ending;
  if (!chord.length) return performance;
  const second = pacesOf(tune)[0] / 60;
  const from = Math.max(...chord.map(({ start }) => start));
  const written = (performance.length - from) / second;
  const hold = from + holdOf(written, isSung ? BEFORE_VERSE : BEFORE_MUSIC) * second;
  /* Le passage suivant peut s’ouvrir sur un silence. */
  const rest = Math.min(...next.notes.map(({ start }) => start));
  /* Le rang, dans sa mesure, du temps par où la suite commence. */
  const entry = placesOf(tune)[next.steps[0]?.beat ?? 0].rank;
  if (isSung) {
    const end = beatFrom(hold + LEAST_PAUSE * second - rest, performance, ending, entry);
    const pause = Math.min(MOST_PAUSE, Math.max(LEAST_PAUSE, (end + rest - hold) / second));
    const until = end + rest - (pause - TRAIL) * second;
    return parting(held(performance, ending, until, end), from, until, second);
  }

  const shaped = (whole: Performance, levels: number[]) => ({
    ...whole,
    notes: whole.notes.map((note, rank) =>
      chord.includes(performance.notes[rank])
        ? { ...note, levels: levels.map((level) => level * (note.levels?.slice(-1)[0] ?? 1)) }
        : note,
    ),
  });

  const led = dominantBetween(
    chord.map(({ height }) => height),
    entriesOf(chord, next),
  );
  const lead = led ? leadOf(ending, second) * beat : 0;
  const end = beatFrom(hold + lead, performance, ending, entry);
  const turn = end - lead;
  if (!led) return shaped(held(performance, ending, turn + rest, turn), HELD_LEVELS);
  const whole = shaped(held(performance, ending, turn, end), HELD_LEVELS);
  const leading = led.map((height, rank): SungNote => ({
    voice: chord[rank].voice,
    height,
    start: turn,
    length: lead + rest,
    levels: LED_LEVELS,
    bound: true,
  }));
  return { ...whole, notes: [...whole.notes, ...leading] };
}

/** Un passage qui finit : son dernier accord commence à `from`, et l’écrit s’arrête à `turn`. */
export interface Closing extends Performance {
  from: number;
  turn: number;
}

/** Le dernier accord se tient, sans rien d’autre. */
function rested(tune: Tune, performance: Performance): Closing {
  const ending = endingOf(tune, performance);
  const second = pacesOf(tune)[0] / 60;
  const { length: turn } = performance;
  const from = Math.max(0, ...ending.chord.map(({ start }) => start));
  const end = Math.max(turn, from + FINAL_CHORD * second);
  return { ...held(performance, ending, end, end), from, turn: Math.min(turn, (from + end) / 2) };
}

/** Un « Amen » sans paroles : le dernier accord va à la sous-dominante, revient, et se pose. */
export function concluded(tune: Tune, performance: Performance): Closing {
  const { chord, beat, size, rank } = endingOf(tune, performance);
  const second = pacesOf(tune)[0] / 60;
  const full = size < 3 ? size * 2 : size;
  const bar = full * beat > LONG_SWAY * second ? Math.ceil(full / 2) : full;
  const turn = performance.length + (size - 1 - rank) * beat;
  const back = turn + bar * beat;
  const end = back + FINAL_CHORD * second;
  /* Le retard se résout sur un temps. */
  const most = Math.max(LEAST_DELAY, Math.floor((LONGEST_DELAY * second) / beat));
  const delay = Math.min(Math.ceil(bar / 2), most) * beat;
  const swayed = swayOf(chord.map(({ height }) => height));
  const sways = chord.flatMap((note): SungNote[] => {
    const sway = swayed(note.height);
    if (!sway) return [lasting(note, end)];
    const home = back + (sway.late ? delay : 0);
    return [
      lasting(note, turn),
      { ...note, height: sway.away, start: turn, length: home - turn, bound: true },
      { ...note, height: sway.home, start: home, length: end - home },
    ];
  });
  return {
    notes: [...performance.notes.filter((note) => !chord.includes(note)), ...sways],
    steps: beating(performance, beat, end),
    length: end,
    from: Math.max(0, ...chord.map(({ start }) => start)),
    turn,
  };
}

/** Une réponse de l’assemblée : assez longue, elle a son « Amen » sans paroles, sauf si elle le chante déjà. */
export function settled(tune: Tune, performance: Performance, isClosed: boolean): Closing {
  const { chord } = endingOf(tune, performance);
  const swayed = swayOf(chord.map(({ height }) => height));
  const isLong = performance.length >= (LEAST_SONG * pacesOf(tune)[0]) / 60;
  const sways = !isClosed && isLong && chord.some(({ height }) => swayed(height));
  return sways ? concluded(tune, performance) : rested(tune, performance);
}
