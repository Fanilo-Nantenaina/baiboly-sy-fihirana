import { chordOf, DOMINANT_SEVENTH, isIn, MAJOR, MINOR_SEVENTH, type Chord } from "./chords";
import { pitchOf } from "./harmony";
import {
  cutAt,
  endsAt,
  entersWithin,
  isBefore,
  isSame,
  isUnder,
  noteAt,
  type Lines,
} from "./lines";
import type { SungNote } from "./performance";
import type { Voice } from "./score";

/** Un accord de liaison : ce qu’il fait entendre par rapport à celui qu’il amène. */
type Role = "stay" | "dominant" | "beyond" | "second" | "fourth" | "sixth";
interface Choice extends Chord {
  role: Role;
}

/** Un moment où la basse tient : les voix du dessous y sont libres. */
export interface Slot {
  from: number;
  to: number;
}

/** Une attente, de son premier moment libre à l’accord qui la suit. */
export interface Wait {
  slots: Slot[];
  /** Le « do » de l’endroit. */
  tonic: number;
}

interface Path {
  cost: number;
  roles: Role[];
  /** Les hauteurs de chaque moment, au début puis à la fin. */
  heights: { opened: number[]; closed: number[] }[];
}

const NEVER = 99;
/** Ce que coûte chaque accord juste avant l’arrivée, ou plus tôt. */
const LAST: Record<Role, number> = {
  dominant: 0,
  fourth: 2,
  sixth: 4.5,
  stay: 6,
  second: 5,
  beyond: NEVER,
};
const EARLIER: Record<Role, number> = {
  beyond: 0,
  second: 1,
  fourth: 1,
  sixth: 1,
  stay: 1.5,
  dominant: 2.5,
};
/** Un enchaînement qui coule, ou qui heurte ; les autres ne coûtent rien. */
const FOLLOWING: Partial<Record<`${Role}-${Role}`, number>> = {
  "stay-stay": 2.5,
  "fourth-stay": -4,
  "sixth-stay": -2.5,
  "fourth-fourth": 2,
  "sixth-sixth": 2,
  "dominant-dominant": 2,
  "dominant-second": 6,
  "dominant-fourth": 6,
  "dominant-beyond": 6,
  "dominant-sixth": 4,
  "second-stay": 4,
  "second-fourth": 3,
};
const FAULTS = {
  third: 4,
  seventh: 2,
  root: 1.5,
  doubled: 5,
  parallel: 5,
  still: 1.5,
  inverted: 4,
};
/** Une voix du milieu ne saute pas ; la basse marche, ou descend chercher sa fondamentale. */
const NEAR = 4;
const BASS_NEAR = 7;
/** La basse ne descend guère sous ce que l’air lui écrit. */
const BELOW = 2;
const LEAST_VOICES = 3;
const KEPT_PATHS = 10;
const ARRIVING = 0.4;
const RISING_BASS = 2.5;
/** Un peu sous les voix qui chantent. */
const LEVELS = [0.85];

/** Les accords qui amènent celui-ci, dans ce ton. */
function choicesFor(target: Chord, here: Chord | undefined, tonic: number): Choice[] {
  const { root } = target;
  const degree = pitchOf(root - tonic);
  const on = (steps: number, role: Role, tones: readonly number[]): Choice => ({
    role,
    root: pitchOf(root + steps),
    tones,
  });
  const choices: Choice[] = here ? [{ ...here, role: "stay" }] : [];
  const isMajor = target.tones[1] === MAJOR[1];
  if (isMajor && [0, 5, 7].includes(degree)) choices.push(on(7, "dominant", DOMINANT_SEVENTH));
  if (isMajor && degree === 0)
    choices.push(
      on(2, "beyond", DOMINANT_SEVENTH),
      on(2, "second", MINOR_SEVENTH),
      on(5, "fourth", MAJOR),
      on(9, "sixth", MINOR_SEVENTH),
    );
  /* L’accord déjà là ne s’amène pas lui-même. */
  return choices.filter(
    ({ role, root: own, tones }) =>
      role === "stay" || own !== here?.root || tones[1] !== here.tones[1],
  );
}

/** Une quarte ou une sixte sur la dominante se résout en cours de route. */
function settled(height: number, { role, root }: Choice): number | undefined {
  if (role !== "dominant" && role !== "beyond") return undefined;
  const degree = pitchOf(height - root);
  return degree === 9 ? height - 2 : degree === 5 ? height - 1 : undefined;
}

/** La basse descend de la dominante à la tierce par la septième. */
function leaning(height: number, next: number, { role, root }: Choice): number {
  const isLeaning = role === "dominant" && pitchOf(height - root) === 0 && height - next === 3;
  return isLeaning ? height - 2 : height;
}

function moveCost(from: number, to: number, isBass: boolean): number {
  const size = Math.abs(to - from);
  if (!isBass) return size;
  return size === 0 ? FAULTS.still : size <= 2 ? 0 : size <= 4 ? 1 : 2;
}

function isParallel(from: number[], to: number[], one: number, other: number): boolean {
  const gaps = [from[one] - from[other], to[one] - to[other]].map(pitchOf);
  return (
    (to[one] - from[one]) * (to[other] - from[other]) > 0 &&
    gaps[0] === gaps[1] &&
    [0, 7].includes(gaps[1])
  );
}

/** Les défauts d’un accord après un autre, de la voix haute à la basse. */
function costOf(before: number[], after: number[], chord?: Choice): number {
  /* L’arrivée est écrite : ses sauts sont à l’auteur. */
  const share = chord ? 1 : ARRIVING;
  let cost = 0;
  after.forEach((height, rank) => {
    if (rank) cost += share * moveCost(before[rank], height, rank === after.length - 1);
    for (let other = rank + 1; other < after.length; other++) {
      if (height <= after[other]) cost += NEVER;
      if (isParallel(before, after, rank, other)) cost += share * FAULTS.parallel;
    }
  });
  if (!chord || chord.role === "stay") return cost;
  const degrees = after.map((height) => pitchOf(height - chord.root));
  const count = (tone: number) => degrees.filter((it) => it === tone).length;
  const [, third, , seventh] = chord.tones;
  /* Au-delà de la dominante, la sensible à la basse y mène d’un demi-ton. */
  if (chord.role === "beyond" && degrees[degrees.length - 1] === third) cost -= RISING_BASS;
  if (!count(0)) cost += FAULTS.root;
  if (!count(third)) cost += FAULTS.third;
  if (chord.tones === DOMINANT_SEVENTH) {
    if (!count(seventh)) cost += FAULTS.seventh;
    if (count(third) > 1 || count(seventh) > 1) cost += FAULTS.doubled;
  }
  return cost;
}

/** Les hauteurs qu’une voix libre peut prendre dans cet accord. */
function reachOf(from: number, chord: Chord, isBass: boolean, floor: number): number[] {
  const far = isBass ? BASS_NEAR : NEAR;
  return Array.from({ length: 2 * far + 1 }, (_, at) => from - far + at).filter(
    (height) => height >= floor && isIn(chord, height),
  );
}

/** Le meilleur chemin d’accords pendant l’attente, sans toucher aux notes écrites. */
function pathOf(
  fixed: (number | undefined)[][],
  before: number[],
  after: number[],
  choices: Choice[],
  floor: number,
) {
  let paths: Path[] = [{ cost: 0, roles: [], heights: [] }];
  fixed.forEach((own, slot) => {
    const isLast = slot === fixed.length - 1;
    const next: Path[] = [];
    for (const path of paths)
      for (const choice of choices) {
        const role = path.roles[slot - 1] ?? "stay";
        const worth =
          (isLast ? LAST : EARLIER)[choice.role] + (FOLLOWING[`${role}-${choice.role}`] ?? 0);
        if (worth >= NEVER || (role === "beyond" && choice.role !== "dominant")) continue;
        const from = path.heights[slot - 1]?.closed ?? before;
        const options = own.map((height, rank) => {
          if (height === undefined)
            return choice.role === "stay" && slot === 0
              ? [from[rank]]
              : reachOf(from[rank], choice, rank === own.length - 1, floor);
          const isInner = rank > 0 && rank < own.length - 1;
          return isIn(choice, height) ||
            (isInner && choice.role === "stay") ||
            (isInner && settled(height, choice) !== undefined)
            ? [height]
            : [];
        });
        const search = (opened: number[]) => {
          if (opened.length < own.length)
            return options[opened.length].forEach((it) => {
              if (!opened.length || it < opened[opened.length - 1]) search([...opened, it]);
            });
          const closed = opened.map((height, rank) => {
            if (isLast && rank === own.length - 1) return leaning(height, after[rank], choice);
            const isFree = own[rank] === undefined || !rank || isIn(choice, height);
            return isFree ? height : (settled(height, choice) ?? height);
          });
          const isInverted =
            choice.tones === DOMINANT_SEVENTH &&
            pitchOf(opened[opened.length - 1] - choice.root) === DOMINANT_SEVENTH[3];
          const cost =
            (isInverted ? FAULTS.inverted : 0) +
            path.cost +
            worth +
            costOf(from, closed, choice) +
            (isLast ? costOf(closed, after) : 0);
          if (cost < NEVER)
            next.push({
              cost,
              roles: [...path.roles, choice.role],
              heights: [...path.heights, { opened, closed }],
            });
        };
        search([]);
      }
    paths = next.sort((one, other) => one.cost - other.cost).slice(0, KEPT_PATHS);
  });
  return paths.at(0);
}

/** Pendant l’attente, les voix du dessous vont vers l’accord suivant ; rien, si aucun chemin ne vaut mieux que tenir. */
export function linkOver(lines: Lines, { slots, tonic }: Wait): Lines | undefined {
  const voices = [...lines.keys()];
  const [first, last] = [slots[0], slots[slots.length - 1]];
  const heightsAt = (at: number) => voices.map((voice) => noteAt(lines.get(voice)!, at)?.height);
  const before = heightsAt(first.from - (first.to - first.from) / 8);
  const after = heightsAt(last.to);
  const isWhole = (heights: (number | undefined)[]): heights is number[] =>
    heights.every((it) => it !== undefined);
  if (voices.length < LEAST_VOICES || !isWhole(before) || !isWhole(after)) return undefined;
  const [here, target] = [chordOf(before), chordOf(after)];
  if (!target || (slots.length === 1 && here?.root === target.root)) return undefined;
  const fixed = slots.map(({ from }) =>
    voices.map((voice) => {
      const note = noteAt(lines.get(voice)!, from);
      return note && isUnder(voice) && isBefore(note.start, from) ? undefined : note?.height;
    }),
  );
  const own = [...lines.values()];
  const isOpen = ({ from, to }: Slot) =>
    own.some((line) => {
      const note = noteAt(line, from);
      return !note || isBefore(endsAt(note), to) || entersWithin(line, from, to);
    });
  /* La mélodie se repose : elle ne reprend qu’au dernier moment. */
  const melody = lines.get("S") ?? own[0];
  const isSinging = ({ from }: Slot) => isSame(noteAt(melody, from)!.start, from);
  if (slots.some(isOpen) || slots.slice(0, -1).some(isSinging)) return undefined;
  const bass = own[own.length - 1].filter(({ added }) => !added);
  const floor = Math.min(...bass.map(({ height }) => height)) - BELOW;
  const path = pathOf(fixed, before, after, choicesFor(target, here, tonic), floor);
  if (!path || path.roles.every((role) => role === "stay")) return undefined;
  if (slots.length === 1 && path.roles[0] !== "dominant") return undefined;
  const linked: Lines = new Map(lines);
  voices.forEach((voice, rank) => {
    if (isUnder(voice))
      linked.set(
        voice,
        rewritten(
          lines.get(voice)!,
          voice,
          slots,
          path.heights.map(({ opened, closed }) => [opened[rank], closed[rank]]),
        ),
      );
  });
  return linked;
}

/** La ligne d’une voix, ses tenues remplacées par ces hauteurs ; une hauteur gardée ne se réattaque pas. */
function rewritten(line: SungNote[], voice: Voice, slots: Slot[], heights: number[][]): SungNote[] {
  const [begun, ended] = [slots[0].from, slots[slots.length - 1].to];
  const parts = slots.flatMap(({ from, to }, slot) => {
    const [opened, closed] = heights[slot];
    const middle = opened === closed ? to : (from + to) / 2;
    return [
      { from, to: middle, height: opened },
      ...(middle < to ? [{ from: middle, to, height: closed }] : []),
    ];
  });
  /* La basse repart avant que cette voix ait fini : elle retrouve sa note et la tient jusqu’au bout. */
  const rest = noteAt(line, ended);
  if (rest && isBefore(rest.start, ended))
    parts.push({ from: ended, to: endsAt(rest), height: rest.height });
  const own = line
    .filter((note) => isBefore(note.start, begun))
    .map((note) => (endsAt(note) > begun ? cutAt(note, begun) : note));
  for (const { from, to, height } of parts) {
    const last = own[own.length - 1];
    const written = line.find((note) => isSame(note.start, from));
    if (written) own.push(cutAt(written, Math.min(to, endsAt(written))));
    else if (last && last.height === height && isSame(endsAt(last), from))
      own[own.length - 1] = cutAt(last, to);
    else
      own.push({
        voice,
        height,
        start: from,
        length: to - from,
        levels: LEVELS,
        bound: true,
        added: true,
      });
  }
  return [...own, ...line.filter((note) => !isBefore(note.start, ended))];
}
