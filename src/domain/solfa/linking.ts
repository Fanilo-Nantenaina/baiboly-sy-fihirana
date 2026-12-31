import { chordOf, DOMINANT_SEVENTH, isIn, MAJOR, MINOR_SEVENTH, rubs, type Chord } from "./chords";
import { leadsWell, resolves, restsOnFifth } from "./leading";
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
import { isInScale, pitchOf } from "./pitch";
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
  /** Le poids du temps où il commence. */
  weight: number;
}

/** Une attente, de son premier moment libre à l’accord qui la suit. */
export interface Wait {
  slots: Slot[];
  /** Le « do » de l’endroit. */
  tonic: number;
  /** Les notes que l’air chante lui-même tout près, à l’octave près. */
  sung: ReadonlySet<number>;
  /** Ce qui suit tombe sur un temps faible : une levée, où rien n’arrive. */
  endsWeak?: boolean;
}

/** Un moment de l’attente : ce que la partition y écrit, et les voix qu’elle laisse libres. */
interface Moment {
  written: number[];
  isFree: boolean[];
  weight: number;
}

/** Une attente, de l’accord qui la précède à celui qui la suit. */
interface Passage {
  moments: Moment[];
  before: number[];
  after: number[];
  here?: Chord;
  tonic: number;
  floor: number;
}

interface Path {
  cost: number;
  chords: Choice[];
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
  still: 1.5,
  inverted: 4,
};
/** Une voix du milieu ne saute pas ; la basse marche, ou descend chercher sa fondamentale. */
const NEAR = 4;
const BASS_NEAR = 7;
const OCTAVE = 12;
/** La basse ne descend guère sous ce que l’air lui écrit. */
const BELOW = 2;
const LEAST_VOICES = 3;
const KEPT_PATHS = 24;
const ARRIVING = 0.4;
const RISING_BASS = 2.5;
/** Un peu sous les voix qui chantent. */
const LEVELS = [0.85];

/** Les accords qui amènent celui-ci, dans ce ton ; hors du ton, seulement avec des notes que l’air chante déjà. */
function choicesFor(target: Chord, here: Chord | undefined, { tonic, sung }: Wait): Choice[] {
  const { root } = target;
  const degree = pitchOf(root - tonic);
  const on = (steps: number, role: Role, tones: readonly number[]): Choice => ({
    role,
    root: pitchOf(root + steps),
    tones,
  });
  const choices: Choice[] = here ? [{ ...here, role: "stay" }] : [];
  const isMajor = target.tones[1] === MAJOR[1];
  const belongs = ({ root: own, tones }: Chord) =>
    tones.every((tone) => isInScale(own + tone, tonic) || sung.has(pitchOf(own + tone)));
  /* Sans sa dominante, la dominante s’amène par le deuxième degré, et le quatrième par le premier. */
  const plain = on(7, "dominant", degree === 7 ? MINOR_SEVENTH : MAJOR);
  if (isMajor && [0, 5, 7].includes(degree))
    choices.push([on(7, "dominant", DOMINANT_SEVENTH), plain].find(belongs) ?? plain);
  if (isMajor && degree === 0)
    choices.push(
      on(2, "beyond", DOMINANT_SEVENTH),
      on(2, "second", MINOR_SEVENTH),
      on(5, "fourth", MAJOR),
      on(9, "sixth", MINOR_SEVENTH),
    );
  /* L’accord déjà là ne s’amène pas lui-même. */
  return choices.filter(
    (choice) =>
      choice.role === "stay" ||
      (belongs(choice) && (choice.root !== here?.root || choice.tones[1] !== here.tones[1])),
  );
}

/** La basse descend de la dominante à la tierce par la septième. */
function leaning(height: number, next: number, { role, root, tones }: Choice): number {
  const isLeaning =
    role === "dominant" && tones.length > 3 && pitchOf(height - root) === 0 && height - next === 3;
  return isLeaning ? height - 2 : height;
}

function moveCost(from: number, to: number, isBass: boolean): number {
  const size = Math.abs(to - from);
  if (!isBass) return size;
  return size === 0 ? FAULTS.still : size <= 2 ? 0 : size <= 4 ? 1 : 2;
}

/** Ce qui passe d’un accord au suivant : ce que la partition écrit sous chacun, et l’accord quitté. */
interface Move {
  from: number[];
  to: number[];
  sung: [number[], number[]];
  left?: Choice;
  tonic: number;
}

/** Une note ajoutée rejoint l’écrit de près, sans fausse relation ni quintes de suite ; la septième d’un accord ajouté descend. */
function follows({ from, to, sung, left, tonic }: Move): boolean {
  const bass = from.length - 1;
  const isAdded = (rank: number) => [from[rank] !== sung[0][rank], to[rank] !== sung[1][rank]];
  const isLed = (rank: number) => isAdded(rank).some(Boolean);
  const steps = from.every((height, rank) => {
    const [leaves, joins] = isAdded(rank);
    const size = Math.abs(to[rank] - height);
    const isNear = size <= (rank === bass ? BASS_NEAR : NEAR) || (rank === bass && size === OCTAVE);
    if (leaves && !joins && !isNear) return false;
    const isSeventh = left?.tones.length === 4 && pitchOf(height - left.root) === left.tones[3];
    const isOwed = left?.role !== "stay" || isLed(rank);
    return !(isSeventh && isOwed) || to[rank] === height || resolves(height, to[rank]);
  });
  return steps && leadsWell(from, to, isLed, tonic);
}

/** Une note ajoutée ne frotte aucune autre. */
const clashes = (heights: number[], written: number[]) =>
  heights.some(
    (height, rank) =>
      height !== written[rank] &&
      heights.some((other, mate) => mate !== rank && rubs(height, other)),
  );

/** Les défauts d’un accord après un autre, de la voix haute à la basse. */
function costOf(before: number[], after: number[], chord?: Choice): number {
  /* L’arrivée est écrite : ses sauts sont à l’auteur. */
  const share = chord ? 1 : ARRIVING;
  let cost = 0;
  after.forEach((height, rank) => {
    if (rank) cost += share * moveCost(before[rank], height, rank === after.length - 1);
    if (after.slice(rank + 1).some((other) => height <= other)) cost += NEVER;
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
function pathOf(passage: Passage, choices: Choice[]): Path | undefined {
  const { moments, before, after, here, tonic, floor } = passage;
  const bass = before.length - 1;
  const stay: Choice | undefined = here && { ...here, role: "stay" };
  let paths: Path[] = [{ cost: 0, chords: [], heights: [] }];
  moments.forEach(({ written, isFree, weight }, slot) => {
    const isLast = slot === moments.length - 1;
    const earlier = moments[slot - 1];
    const next: Path[] = [];
    for (const path of paths)
      for (const choice of choices) {
        const left = path.chords[slot - 1] ?? stay;
        const role = left?.role ?? "stay";
        const worth =
          (isLast ? LAST : EARLIER)[choice.role] + (FOLLOWING[`${role}-${choice.role}`] ?? 0);
        /* Un accord ne s’installe pas sur un temps pour en enjamber un plus lourd. */
        const isHeldOver =
          slot > 0 && choice.role !== "stay" && role === choice.role && weight > earlier.weight;
        if (worth >= NEVER || isHeldOver || (role === "beyond" && choice.role !== "dominant"))
          continue;
        const from = path.heights[slot - 1]?.closed ?? before;
        const base = (path.heights[slot - 2]?.closed ?? before)[bass];
        const sung = slot ? earlier.written : before;
        const options = written.map((height, rank) => {
          const isInner = rank > 0 && rank < bass;
          if (!isFree[rank])
            return isIn(choice, height) || (isInner && choice.role === "stay") ? [height] : [];
          return choice.role === "stay" && !slot
            ? [height]
            : reachOf(from[rank], choice, rank === bass, floor);
        });
        const search = (opened: number[]) => {
          if (opened.length < written.length)
            return options[opened.length].forEach((it) => {
              if (!opened.length || it < opened[opened.length - 1]) search([...opened, it]);
            });
          const closed = opened.map((height, rank) =>
            isLast && rank === bass ? leaning(height, after[rank], choice) : height,
          );
          /* Ce qui sonne compte, non l’accord visé : une septième sans sa septième est un accord parfait. */
          const leans =
            (slot > 0 && restsOnFifth(chordOf(from), base, from[bass], opened[bass])) ||
            (isLast && restsOnFifth(chordOf(closed), from[bass], closed[bass], after[bass]));
          if (leans || clashes(opened, written) || clashes(closed, written)) return;
          if (!follows({ from, to: opened, sung: [sung, written], left, tonic })) return;
          const lands = () =>
            follows({ from: closed, to: after, sung: [written, after], left: choice, tonic });
          if (isLast && !lands()) return;
          const isInverted =
            choice.tones === DOMINANT_SEVENTH &&
            pitchOf(opened[bass] - choice.root) === DOMINANT_SEVENTH[3];
          const cost =
            (isInverted ? FAULTS.inverted : 0) +
            path.cost +
            worth +
            costOf(from, closed, choice) +
            (isLast ? costOf(closed, after) : 0);
          if (cost < NEVER)
            next.push({
              cost,
              chords: [...path.chords, choice],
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
export function linkOver(lines: Lines, wait: Wait): Lines | undefined {
  const { slots, tonic } = wait;
  const voices = [...lines.keys()];
  const own = [...lines.values()];
  const [first, last] = [slots[0], slots[slots.length - 1]];
  const heightsAt = (at: number) => own.map((line) => noteAt(line, at)?.height);
  const before = heightsAt(first.from - (first.to - first.from) / 8);
  const after = heightsAt(last.to);
  const isWhole = (heights: (number | undefined)[]): heights is number[] =>
    heights.every((it) => it !== undefined);
  if (voices.length < LEAST_VOICES || !isWhole(before) || !isWhole(after)) return undefined;
  const [here, target] = [chordOf(before), chordOf(after)];
  /* Le même accord repris aussitôt, ou sur une levée : rien n’y mène. */
  const isReturning = here?.root === target?.root && (slots.length === 1 || wait.endsWeak);
  if (!target || isReturning) return undefined;
  const isOpen = ({ from, to }: Slot) =>
    own.some((line) => {
      const note = noteAt(line, from);
      return !note || isBefore(endsAt(note), to) || entersWithin(line, from, to);
    });
  /* La mélodie se repose : elle ne reprend qu’au dernier moment. */
  const melody = lines.get("S") ?? own[0];
  const isSinging = ({ from }: Slot) => isSame(noteAt(melody, from)!.start, from);
  if (slots.some(isOpen) || slots.slice(0, -1).some(isSinging)) return undefined;
  const moments = slots.map(({ from, weight }): Moment => {
    const notes = own.map((line) => noteAt(line, from)!);
    return {
      weight,
      written: notes.map(({ height }) => height),
      isFree: notes.map(({ voice, start }) => isUnder(voice) && isBefore(start, from)),
    };
  });
  const bass = own[own.length - 1].filter(({ added }) => !added);
  const floor = Math.min(...bass.map(({ height }) => height)) - BELOW;
  const passage = { moments, before, after, here, tonic, floor };
  const path = pathOf(passage, choicesFor(target, here, wait));
  if (!path || path.chords.every(({ role }) => role === "stay")) return undefined;
  if (slots.length === 1 && path.chords[0].role !== "dominant") return undefined;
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
