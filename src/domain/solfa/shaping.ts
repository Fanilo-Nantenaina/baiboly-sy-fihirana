import type { Performance, SungNote } from "./performance";

const ROUNDING = 1e-6;
/** Ce que le volume perd, en décibels, avant la conclusion, puis jusqu’à ne plus s’entendre. */
const QUIETER = 8;
const SILENT = 60;
/** En secondes, l’extinction d’un accord avant une pause, comme sous une voûte ; et sa plus grande part de l’accord. */
const PARTING = 1.15;
const MOST_PARTING = 0.6;
/** Elle s’amorce sans qu’on l’entende : 1 tomberait droit. */
const PARTING_CURVE = 1.3;
const FADE_STEPS = 14;
/** Ce que gagne la dernière strophe, atteint aux trois quarts. */
const FULLER = 1.5;
const SUMMIT = 0.75;

/** Les mesures de trop d’un passage : aucune voix n’y bouge, et la note tenue garde au moins une demi-mesure. */
function waitsOf({ notes, length }: Performance, bar: number): [from: number, to: number][] {
  const moves = [...new Set(notes.map(({ start }) => start)), length].sort((a, b) => a - b);
  return moves.flatMap((move, rank): [number, number][] => {
    const next = moves[rank + 1] ?? move;
    const spare = Math.floor((next - move) / bar - 0.5 + ROUNDING) * bar;
    return spare > 0 ? [[next - spare, next]] : [];
  });
}

/** Le même passage, chaque instant déplacé. */
function moved(performance: Performance, move: (at: number) => number): Performance {
  const lasting = (start: number, length: number) => move(start + length) - move(start);
  const { notes, steps, length } = performance;
  return {
    notes: notes.map((it) => ({
      ...it,
      start: move(it.start),
      length: lasting(it.start, it.length),
    })),
    steps: steps
      .map((it) => ({ ...it, at: move(it.at), length: lasting(it.at, it.length) }))
      .filter((it) => it.length > ROUNDING),
    length: move(length),
  };
}

/** Le même passage sans ses longues attentes : elles perdent des mesures entières, la pulsation reste. */
export function flowing(performance: Performance, bar: number): Performance {
  const waits = waitsOf(performance, bar);
  return moved(performance, (at) =>
    waits.reduce((sum, [from, to]) => sum - Math.max(0, Math.min(at, to) - from), at),
  );
}

/** Le même passage, qui se retient peu à peu à partir de `from` : à la fin, chaque temps dure `more` de plus. */
export function eased(performance: Performance, from: number, more: number): Performance {
  const left = performance.length - from;
  return moved(performance, (at) => {
    const late = Math.max(0, at - from);
    return at + (left > 0 ? (more * late * late) / (2 * left) : 0);
  });
}

/** Le même passage, dont chaque temps dure `more` de plus. */
export const slowed = (performance: Performance, more: number) =>
  moved(performance, (at) => at * (1 + more));

/** La force d’une note à une part de sa durée. */
function levelAt(levels: number[], share: number): number {
  const place = share * (levels.length - 1);
  const low = Math.min(Math.floor(place), levels.length - 1);
  const high = Math.min(low + 1, levels.length - 1);
  return levels[low] + (levels[high] - levels[low]) * (place - low);
}

/** Une note, sa force multipliée à chaque instant ; `grain` : le pas, en temps. */
function shadedNote(note: SungNote, force: (at: number) => number, grain = 1): SungNote {
  const given = note.levels ?? [1];
  const count = Math.max(1, given.length - 1, Math.ceil(note.length / grain - ROUNDING));
  const levels = Array.from(
    { length: count + 1 },
    (_, rank) => levelAt(given, rank / count) * force(note.start + (note.length * rank) / count),
  );
  return { ...note, levels };
}

/** Le même passage, sa force multipliée à chaque instant. */
function shaded(performance: Performance, force: (at: number) => number): Performance {
  return {
    ...performance,
    notes: performance.notes.map((note) => shadedNote(note, force)),
    steps: performance.steps.map((step) => ({
      ...step,
      level: (step.level ?? 1) * force(step.at),
    })),
  };
}

/** Le même passage, dont le dernier accord, tenu depuis `from`, s’éteint lentement jusqu’à `until`. */
export function parting(
  performance: Performance,
  from: number,
  until: number,
  second: number,
): Performance {
  const fade = Math.min(PARTING * second, (until - from) * MOST_PARTING);
  const force = (at: number) => {
    const gone = Math.max(0, (at - (until - fade)) / fade);
    return 10 ** ((-SILENT * gone ** PARTING_CURVE) / 20);
  };
  return {
    ...performance,
    notes: performance.notes.map((note) =>
      note.start + note.length > from + ROUNDING
        ? shadedNote(note, force, fade / FADE_STEPS)
        : note,
    ),
  };
}

/** Le même passage, qui s’amplifie jusqu’à son sommet, et s’y tient. */
export const swelling = (performance: Performance) =>
  shaded(performance, (at) => {
    const share = Math.min(1, at / (performance.length * SUMMIT));
    return 1 + (FULLER - 1) * share;
  });

/** Le passage s’adoucit à partir de `from`, puis s’éloigne après `turn` jusqu’à ne plus s’entendre. */
export function fading(performance: Performance, from: number, turn: number): Performance {
  const { length } = performance;
  const shareOf = (at: number, begun: number, ended: number) =>
    ended > begun ? Math.min(1, Math.max(0, (at - begun) / (ended - begun))) : 1;
  return shaded(performance, (at) => {
    const lost = QUIETER * shareOf(at, from, turn);
    const left = at > turn ? (SILENT - QUIETER) * shareOf(at, turn, length) ** 2 : 0;
    return 10 ** (-(lost + left) / 20);
  });
}

/** Là où tout le chœur se tairait : d’un accord au suivant. */
function silencesOf({ notes }: Performance): [from: number, to: number][] {
  const silences: [number, number][] = [];
  let end = Infinity;
  for (const { start, length } of [...notes].sort((one, other) => one.start - other.start)) {
    if (start > end + ROUNDING) silences.push([end, start]);
    end = end === Infinity ? start + length : Math.max(end, start + length);
  }
  return silences;
}

/** Le même passage sans silence : le dernier accord sonne jusqu’au suivant, sauf après un vers orné, où le chœur respire. */
export function sustained(performance: Performance): Performance {
  const silences = silencesOf(performance);
  const notes = performance.notes.map((note) => {
    const end = note.start + note.length;
    const silence = silences.find(([from]) => Math.abs(from - end) < ROUNDING);
    return silence && !note.settled ? { ...note, length: silence[1] - note.start } : note;
  });
  return { ...performance, notes };
}

/** Le même passage, chanté lié : une note ne se détache que pour se répéter. */
export function bound(performance: Performance): Performance {
  const next = new Map<string, Set<number>>();
  for (const { voice, start, height } of performance.notes) {
    const key = `${voice} ${start.toFixed(4)}`;
    next.set(key, (next.get(key) ?? new Set()).add(height));
  }
  const notes = performance.notes.map((note) => {
    const after = next.get(`${note.voice} ${(note.start + note.length).toFixed(4)}`);
    return note.bound || (after && !after.has(note.height)) ? { ...note, bound: true } : note;
  });
  return { ...performance, notes };
}
