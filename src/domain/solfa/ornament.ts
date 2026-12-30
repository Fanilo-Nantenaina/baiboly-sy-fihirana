import { linkOver, type Slot } from "./linking";
import { endsAt, entersWithin, isBefore, isUnder, linesOf, noteAt, type Lines } from "./lines";
import { pacesOf } from "./pace";
import { passThrough, type Place } from "./passing";
import { shiftsOf, stepAt, type Performance, type Step } from "./performance";
import type { Tune } from "./score";

/** En secondes : un accord de liaison plus court bouscule, un temps plus long en porte deux. */
const LEAST_SLOT = 0.4;
const LONG_BEAT = 0.85;
/** Une note de passage prend la moitié du temps, sauf s’il est déjà bref. */
const LEAST_UNIT = 0.2;
const MOST_SLOTS = 3;

/** Les moments où la basse tient une note déjà posée, d’affilée. */
function waitsOf(lines: Lines, steps: Step[], second: number): { slots: Slot[]; beat: number }[] {
  const [bass] = [...lines.values()].slice(-1);
  const waits: { slots: Slot[]; beat: number }[] = [];
  let run: Step[] = [];
  const close = () => {
    if (run.length) waits.push({ slots: slotsOf(run, second), beat: run[0].beat });
    run = [];
  };
  for (const step of steps) {
    const end = step.at + step.length;
    const note = noteAt(bass, step.at);
    const isHeld =
      !!note && !note.settled && isBefore(note.start, step.at) && !isBefore(endsAt(note), end);
    const isStill = [...lines.values()].every((line) => !entersWithin(line, step.at, end));
    if (!isHeld || !isStill) close();
    if (isHeld && isStill) run.push(step);
    else if (isHeld) run = [];
  }
  return waits;
}

/** Les temps d’une attente, regroupés ou partagés selon l’allure ; seuls les derniers bougent. */
function slotsOf(run: Step[], second: number): Slot[] {
  const seconds = run[0].length / second;
  const bounds = [...run.map(({ at }) => at), run[run.length - 1].at + run[run.length - 1].length];
  const pairs = bounds.slice(1).map((to, rank) => ({ from: bounds[rank], to }));
  const slots =
    seconds >= LONG_BEAT
      ? pairs.flatMap(({ from, to }) => [
          { from, to: (from + to) / 2 },
          { from: (from + to) / 2, to },
        ])
      : seconds < LEAST_SLOT
        ? pairs.flatMap(({ to }, rank) =>
            (pairs.length - rank) % 2 && rank ? [{ from: pairs[rank - 1].from, to }] : [],
          )
        : pairs;
  return slots.slice(-MOST_SLOTS);
}

/** Le même passage, où des notes successives remplacent les longues tenues ; la mélodie et les notes écrites restent. */
export function ornamented(tune: Tune, performance: Performance): Performance {
  const { steps, notes } = performance;
  let lines = linesOf(performance);
  /* Une mélodie qui se divise ne se suit pas : rien ne s’orne dessous. */
  const isFollowed = notes.every(({ voice }) => isUnder(voice) || lines.has(voice));
  if (!isFollowed || lines.size < 2 || !steps.length) return performance;
  const kept = notes.filter(({ voice }) => !lines.has(voice));
  const second = pacesOf(tune)[0] / 60;
  const shifts = shiftsOf(tune);
  for (const { slots, beat } of waitsOf(lines, steps, second))
    if (slots.length) lines = linkOver(lines, { slots, tonic: shifts[beat] }) ?? lines;
  const placeAt = (at: number): Place => {
    const { beat, length } = stepAt(performance, at);
    const half = length / 2;
    return { beat: length, unit: half / second < LEAST_UNIT ? length : half, tonic: shifts[beat] };
  };
  for (const voice of [...lines.keys()].filter(isUnder).reverse())
    lines = passThrough(lines, voice, placeAt);
  return { ...performance, notes: [...kept, ...[...lines.values()].flat()] };
}
