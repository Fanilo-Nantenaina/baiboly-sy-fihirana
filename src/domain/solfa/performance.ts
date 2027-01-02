import { sizesOf } from "./metre";
import { pacesOf } from "./pace";
import { heightOf, LOWER_VOICES_DROP, OCTAVE, toneOf } from "./pitch";
import { pickupWithin, readPulse } from "./pulse";
import { isVoice, rowsOf, type Bar, type Group, type Trail, type Tune, type Voice } from "./score";

/** Durées et places en temps, depuis le début de l’air, à l’allure de son début. */
export interface SungNote {
  voice: Voice;
  /** Demi-tons au-dessus du « do » de l’air. */
  height: number;
  start: number;
  length: number;
  /** Sa force, de son début à sa fin, à intervalles égaux ; pleine si rien ne le dit. */
  levels?: number[];
  /** Elle sonne jusqu’à la suivante, sans se détacher. */
  bound?: boolean;
  /** La partition ne l’écrit pas : elle orne une tenue. */
  added?: boolean;
  /** Elle appartient à une fin de vers déjà ornée : rien ne s’y ajoute. */
  settled?: boolean;
}

/** Un temps chanté : quand il tombe, et lequel c’est sur la partition. */
export interface Step {
  at: number;
  beat: number;
  /** Sans ce que le point d’orgue ajoute. */
  length: number;
  /** Sa force ; pleine si rien ne le dit. */
  level?: number;
}

export interface Performance {
  notes: SungNote[];
  steps: Step[];
  length: number;
}

/** Quand la dernière voix se tait : un air peut s’écrire avec un silence à la fin. */
export const endOf = ({ notes }: Performance) =>
  Math.max(0, ...notes.map(({ start, length }) => start + length));

interface Part {
  /** Deux lignes d’une même voix ne se prolongent pas l’une l’autre. */
  line: string;
  voice: Voice;
  pulse: string;
}

/** Ce que la partition écrit sur un temps. */
interface Beat {
  parts: Part[];
  shift: number;
  length: number;
  /** Ce qu’il dure en plus, et la part du temps où cela s’ajoute : avant la levée de la mélodie, sinon à la fin. */
  more: number;
  held: number;
  /** La fiche le laisse vide : la levée qui le suit se chante à sa place. */
  spare: boolean;
  /** Il ouvre une mesure que l’air n’écrit pas en entier. */
  lifts: boolean;
  /** Ce que le chœur chante à partir d’ici à la place des `count` derniers temps du vers. */
  ending?: { beats: Beat[]; count: number; levels?: number[]; breath: number; before?: number };
}

const DROPS: Record<Voice, number> = {
  D: 0,
  S: 0,
  A: 0,
  T: LOWER_VOICES_DROP,
  B: LOWER_VOICES_DROP,
};
/** Un point d’orgue tient la note un temps de plus. */
const FERMATA = 1;
const ROUNDING = 1e-6;

/** Une nouvelle tonalité déplace le « do » au plus près, ou à `octaves` de là. */
function shiftTo(key: string, home: string, octaves = 0): number {
  const gap = toneOf(key) - toneOf(home);
  const nearest = gap > 6 ? gap - OCTAVE : gap < -6 ? gap + OCTAVE : gap;
  return nearest + octaves * OCTAVE;
}

function partsOf(group: Group, bar: Bar, beat: number): Part[] {
  const seen = new Map<Voice, number>();
  return rowsOf(group).flatMap((voice, row) => {
    if (!isVoice(voice)) return [];
    const rank = (seen.get(voice) ?? 0) + 1;
    seen.set(voice, rank);
    return [{ line: `${voice}${rank}`, voice, pulse: bar.lines[row][beat] }];
  });
}

function endingOf({ beats, ending }: Bar, shift: number, length: number): Beat["ending"] {
  if (!ending) return undefined;
  const lines = Object.entries(ending.lines) as [Voice, string[]][];
  const count = Math.max(...lines.map(([, pulses]) => pulses.length));
  return {
    beats: Array.from({ length: count }, (_, beat) => ({
      parts: lines.map(([voice, pulses]) => ({
        line: `${voice}1`,
        voice,
        pulse: pulses[beat] ?? "",
      })),
      shift,
      length,
      more: 0,
      held: 1,
      spare: false,
      lifts: false,
    })),
    count: beats.length - ending.from,
    levels: ending.force === undefined ? undefined : [ending.force],
    breath: ending.breath ?? 0,
    before: ending.before,
  };
}

/** Les temps de l’air, dans l’ordre où ils sont écrits. */
function beatsOf(tune: Tune): Beat[] {
  const paces = pacesOf(tune);
  const sizes = sizesOf(tune);
  let shift = 0;
  return tune.groups.flatMap((group, index) =>
    group.bars.flatMap((bar) =>
      Array.from({ length: bar.beats.length }, (_, beat): Beat => {
        const change = bar.keys?.find(([from]) => from === beat);
        if (change) shift = shiftTo(change[1], tune.key, change[2]);
        const length = paces[0] / paces[index];
        const parts = partsOf(group, bar, beat);
        return {
          ending: bar.ending?.from === beat ? endingOf(bar, shift, length) : undefined,
          parts,
          shift,
          length,
          held: pickupWithin(parts[0]?.pulse ?? "") ?? 1,
          spare: beat >= bar.beats.length - (bar.rest ?? 0),
          lifts: beat === 0 && bar.beats.length < sizes[index],
          more: Math.max(
            bar.signs?.some(([kind, at]) => kind === "fermata" && at === beat) ? FERMATA : 0,
            (bar.recited?.find(([at]) => at === beat)?.[1] ?? 1) - 1,
          ),
        };
      }),
    ),
  );
}

/** Le « do » de chaque temps écrit, en demi-tons depuis celui de l’air. */
export const shiftsOf = (tune: Tune) => beatsOf(tune).map(({ shift }) => shift);

/** Début de chaque mesure, en temps écrits. */
export function barStarts({ groups }: Tune): number[] {
  let at = 0;
  return groups.flatMap(({ bars }) =>
    bars.map(({ beats }) => {
      const start = at;
      at += beats.length;
      return start;
    }),
  );
}

/** Le chemin d’une strophe dans la partition ; absent, elle se lit d’un bout à l’autre. */
export const trailOf = ({ routes }: Tune, verse: number, isLast: boolean): Trail | undefined =>
  (isLast ? routes?.last : undefined) ?? routes?.[verse] ?? routes?.["*"];

/** `isAdorned` : les fins de vers se chantent comme le chœur les orne. */
export function perform(tune: Tune, trail?: Trail, isAdorned = false): Performance {
  const written = beatsOf(tune);
  const notes: SungNote[] = [];
  const steps: Step[] = [];
  const lasts = new Map<string, SungNote>();
  let at = 0;

  const sing = (
    { line, voice, pulse }: Part,
    { shift, length, more, held }: Beat,
    marks: Partial<SungNote> = {},
  ) => {
    let start = at;
    let passed = 0;
    readPulse(pulse).forEach(({ sound, length: part }) => {
      const holds = passed < held - ROUNDING && passed + part >= held - ROUNDING;
      const lasting = (part + (holds ? more : 0)) * length;
      passed += part;
      const last = lasts.get(line);
      if (sound === "hold") {
        if (last && Math.abs(last.start + last.length - start) < ROUNDING) {
          last.length += lasting;
          last.settled ||= marks.settled;
        }
      } else if (sound !== "rest") {
        const height = heightOf(sound.name, sound.octave) + shift + DROPS[voice];
        const note = { voice, height, start, length: lasting, ...marks };
        lasts.set(line, note);
        notes.push(note);
      }
      start += lasting;
    });
  };

  const perMillisecond = pacesOf(tune)[0] / 60_000;
  const legs = trail ?? [[0, written.length]];
  legs.forEach(([from, to], leg) => {
    const after = (beat: number) => (beat + 1 < to ? beat + 1 : legs[leg + 1]?.[0]);
    const isDue = ({ count, before }: NonNullable<Beat["ending"]>, beat: number) =>
      beat + count <= to && (before === undefined || before === after(beat + count - 1));
    for (let beat = from; beat < to;) {
      const own = written[beat];
      const next = after(beat);
      if (own.spare && next !== undefined && written[next]?.lifts) {
        beat++;
        continue;
      }
      const ending = isAdorned && own.ending && isDue(own.ending, beat) ? own.ending : undefined;
      const count = ending?.count ?? 1;
      (ending?.beats ?? [own]).forEach((it, rank) => {
        const added = rank ? { added: true, levels: ending?.levels } : {};
        steps.push({ at, beat: beat + Math.min(rank, count - 1), length: it.length });
        it.parts.forEach((part) => sing(part, it, ending && { settled: true, ...added }));
        at += (1 + it.more) * it.length;
      });
      if (ending) at += ending.breath * perMillisecond;
      beat += count;
    }
  });
  return { notes, steps, length: at };
}

/** Le temps chanté à cet instant. */
export function stepAt({ steps }: Performance, at: number): Step {
  let low = 0;
  let high = steps.length - 1;
  while (low < high) {
    const middle = Math.ceil((low + high) / 2);
    if (steps[middle].at <= at + ROUNDING) low = middle;
    else high = middle - 1;
  }
  return steps[low];
}

/** Quand un temps de la partition se chante ; le plus proche après lui si la strophe le saute. */
export function momentOf({ steps }: Performance, beat: number): number {
  const later = steps.filter((step) => step.beat >= beat);
  const nearest = Math.min(...later.map((step) => step.beat));
  return later.find((step) => step.beat === nearest)?.at ?? 0;
}
