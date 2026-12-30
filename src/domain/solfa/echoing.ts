import { chordOf, rubs, type Chord } from "./chords";
import { pitchOf } from "./harmony";
import { cutAt, endsAt, isBefore, isSame, linesOf, noteAt, type Lines } from "./lines";
import { pacesOf } from "./pace";
import { shiftsOf, type Performance, type SungNote } from "./performance";
import { VOICES, type Tune, type Voice } from "./score";

/** La fin d’un vers : l’accord que tout le chœur tient avant de commencer le suivant. */
interface Rest {
  from: number;
  to: number;
  beat: number;
  tonic: number;
  here: Chord;
  next: Chord;
}

/** Deux voix, de la plus haute à la plus grave. */
type Pair = [Voice, Voice];

/** Celles qui se répondent, ou les suivantes si elles frottent les voix qui tiennent. */
interface Echo {
  pairs: Pair[];
  levels: number[];
}

/** « ô ↗ô ↗ô ↘ô » : les hommes d’abord ; au vers suivant, plus légers, la mélodie et le ténor. */
const ECHOES: Echo[] = [
  {
    pairs: [
      ["T", "B"],
      ["A", "T"],
    ],
    levels: [0.85],
  },
  {
    pairs: [
      ["S", "T"],
      ["A", "T"],
    ],
    levels: [0.55],
  },
];
const NOTES = 4;
const HELD_BEATS = 2;
const CHOIR: Voice[] = ["S", "A", "T", "B"];
/** En secondes : plus brèves, quatre notes se bousculent. */
const LEAST_UNIT = 0.3;
/** Les hommes redisent leur note, une seule fois. */
const SINGLE: { voices: Pair; levels: number[] } = { voices: ["T", "B"], levels: [0.7] };
/** Vers la sous-dominante, la septième descend d’un degré. */
const SEVENTH_BELOW = 2;
const FOURTH = 5;
const SCALE = [0, 2, 4, 5, 7, 9, 11];
/** Deux voix montent ensemble à la tierce ou à la sixte. */
const TOGETHER = [3, 4, 8, 9];
const FARTHEST = 9;

/** Les temps écrits où un vers commence : après une double barre. */
function openingsOf({ groups }: Tune): Set<number> {
  let at = 0;
  const openings = new Set<number>();
  for (const { beats, double } of groups.flatMap(({ bars }) => bars)) {
    at += beats.length;
    if (double) openings.add(at);
  }
  return openings;
}

const heightsAt = (lines: Lines, at: number) =>
  [...lines.values()].flatMap((line) => noteAt(line, at)?.height ?? []);

function restsOf(tune: Tune, { steps }: Performance, lines: Lines): Rest[] {
  const openings = openingsOf(tune);
  const shifts = shiftsOf(tune);
  return steps.slice(1).flatMap(({ at: to, beat: opened }, rank): Rest[] => {
    const { beat: closed, length: beat } = steps[rank];
    const last = [...lines.values()].map((line) => noteAt(line, to - beat / 8));
    if (!openings.has(opened) || last.some((note) => !note || !isSame(endsAt(note), to))) return [];
    const from = Math.max(...last.map((note) => note!.start));
    const [here, next] = [chordOf(heightsAt(lines, from)), chordOf(heightsAt(lines, to))];
    const isLong = !isBefore(to - from, HELD_BEATS * beat);
    return here && next && isLong ? [{ from, to, beat, tonic: shifts[closed], here, next }] : [];
  });
}

/** Les notes d’une voix : la sienne, puis une note de l’accord plus haut, prise et quittée par le degré d’en dessous. */
function waysUp(height: number, { here, tonic }: Rest): number[][] {
  const isIn = (tones: readonly number[], root: number) => (it: number) =>
    tones.includes(pitchOf(it - root));
  const above = Array.from({ length: FARTHEST }, (_, at) => height + at + 1);
  return above.filter(isIn(here.tones, here.root)).flatMap((top) => {
    const below = [top - 1, top - 2].find(isIn(SCALE, tonic));
    return below !== undefined && below > height ? [[height, below, top, below]] : [];
  });
}

/** Une voix qui bouge reste entre celles qui tiennent, sans les frôler d’un demi-ton. */
const isFree = (voice: Voice, height: number, held: SungNote[]) =>
  held.every((it) => {
    const above = VOICES.indexOf(voice) > VOICES.indexOf(it.voice);
    const gap = above ? it.height - height : height - it.height;
    return gap === 0 || gap > 1;
  });

/** Le plus doux des mouvements communs de deux voix. */
function echoOf(rest: Rest, lines: Lines, pair: Pair): number[][] | undefined {
  const held = [...lines].flatMap(([voice, line]) =>
    pair.includes(voice) ? [] : noteAt(line, rest.from)!,
  );
  const [high, low] = pair.map((voice) => {
    const next = noteAt(lines.get(voice)!, rest.to)!.height;
    return waysUp(noteAt(lines.get(voice)!, rest.from)!.height, rest)
      .filter((way) => way.slice(1).every((height) => isFree(voice, height, held)))
      .map((way) => {
        const rubbed = held.filter(({ height }) => rubs(height, way[1])).length;
        return { way, cost: way[1] - way[0] + Math.abs(next - way[NOTES - 1]) + rubbed };
      });
  });
  const isTogether = (one: number[], other: number[]) =>
    one.slice(1).every((height, at) => {
      const gap = height - other[at + 1];
      return gap > 0 && TOGETHER.includes(pitchOf(gap));
    });
  return high
    .flatMap((one) =>
      low
        .filter((other) => isTogether(one.way, other.way))
        .map((other) => ({ ways: [one.way, other.way], cost: one.cost + other.cost })),
    )
    .sort((one, other) => one.cost - other.cost)
    .at(0)?.ways;
}

/** Une note seule : la septième qui mène à la sous-dominante, sinon la même note redite. */
function singleOf({ to, here, next }: Rest, lines: Lines): Map<Voice, number> {
  const isLeading = pitchOf(next.root - here.root) === FOURTH;
  const { voices } = SINGLE;
  const own = voices.map((voice) => {
    const [line, before] = [lines.get(voice)!, to - 1e-3];
    return { voice, height: noteAt(line, before)!.height, after: noteAt(line, to)!.height };
  });
  const led = own.find(
    ({ height, after }) =>
      pitchOf(height - here.root) === 0 && height > after && height - after <= FOURTH - 1,
  );
  if (isLeading && led) return new Map([[led.voice, led.height - SEVENTH_BELOW]]);
  return new Map(own.map(({ voice, height }) => [voice, height]));
}

/** La tenue d’une voix, arrêtée à `from`, puis ces notes à intervalles égaux. */
function answered(
  line: SungNote[],
  from: number,
  to: number,
  heights: number[],
  levels: number[],
): SungNote[] {
  const unit = (to - from) / heights.length;
  return line.flatMap((note) => {
    if (!isSame(endsAt(note), to)) return [note];
    const added = heights.map((height, at): SungNote => ({
      voice: note.voice,
      height,
      start: from + at * unit,
      length: unit,
      levels,
      added: true,
    }));
    return [cutAt(note, from), ...added];
  });
}

/** Entre deux vers, le chœur ne passe pas droit au suivant : des voix prolongent la dernière syllabe. */
export function echoed(tune: Tune, performance: Performance): Performance {
  const lines = linesOf(performance);
  if (!CHOIR.every((voice) => lines.has(voice)) || lines.size > CHOIR.length) return performance;
  const second = pacesOf(tune)[0] / 60;
  const played: Lines = new Map(lines);
  const sing = (voice: Voice, from: number, to: number, heights: number[], levels: number[]) =>
    played.set(voice, answered(played.get(voice)!, from, to, heights, levels));
  let turn = 0;
  for (const rest of restsOf(tune, performance, lines)) {
    const { from, to, beat, here, next, tonic } = rest;
    const isHome = [here, next].every(({ root }) => root === pitchOf(tonic));
    const unit = beat / 2 / second < LEAST_UNIT ? beat : beat / 2;
    const { pairs, levels } = ECHOES[turn % ECHOES.length];
    const hasRoom = isHome && !isBefore(to - from, NOTES * unit);
    const [echo] = (hasRoom ? pairs : []).flatMap((pair) => {
      const ways = echoOf(rest, lines, pair);
      return ways ? [{ pair, ways }] : [];
    });
    if (echo) {
      turn++;
      /* La première des quatre est la note écrite. */
      const begun = to - (NOTES - 1) * unit;
      echo.pair.forEach((voice, rank) => sing(voice, begun, to, echo.ways[rank].slice(1), levels));
    } else
      for (const [voice, height] of singleOf(rest, lines))
        sing(voice, to - beat, to, [height], SINGLE.levels);
  }
  return { ...performance, notes: [...played.values()].flat() };
}
