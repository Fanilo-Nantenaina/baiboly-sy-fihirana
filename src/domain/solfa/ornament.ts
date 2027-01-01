import { linkOver, type Slot } from "./linking";
import {
  endsAt,
  entersWithin,
  isBefore,
  isUnder,
  linesOf,
  noteAt,
  staysBeside,
  type Lines,
} from "./lines";
import { isAccented, placesOf, strengthOf, type Place as Beat } from "./metronome";
import { pacesOf } from "./pace";
import { passThrough, type Place } from "./passing";
import { shiftsOf, stepAt, type Performance, type Step } from "./performance";
import { pitchOf } from "./pitch";
import type { Tune } from "./score";

/** En secondes : un accord de liaison plus court bouscule, un temps plus long en porte deux. */
const LEAST_SLOT = 0.4;
const LONG_BEAT = 0.85;
/** Une note de passage prend la moitié du temps, sauf s’il est déjà bref. */
const LEAST_UNIT = 0.2;
const MOST_SLOTS = 3;
/** Le poids de la seconde moitié d’un temps : moindre que celui de tout temps. */
const OFFBEAT = 0.25;
/** En temps : une note étrangère au ton ne s’ajoute que si l’air la chante aussi près. */
const NEAR = 4;

/** Une attente : ses moments libres, le temps où elle commence, et si ce qui la suit tombe sur un temps faible. */
interface Found {
  slots: Slot[];
  beat: number;
  endsWeak: boolean;
}

/** Les moments où la basse tient une note déjà posée, d’affilée. */
function waitsOf(lines: Lines, steps: Step[], second: number, metre: Beat[]): Found[] {
  const [bass] = [...lines.values()].slice(-1);
  const waits: Found[] = [];
  let run: Step[] = [];
  const close = ({ beat }: Step) => {
    const endsWeak = !isAccented(metre[beat]);
    if (run.length) waits.push({ slots: slotsOf(run, second, metre), beat: run[0].beat, endsWeak });
    run = [];
  };
  for (const step of steps) {
    const end = step.at + step.length;
    const note = noteAt(bass, step.at);
    const isHeld =
      !!note && !note.settled && isBefore(note.start, step.at) && !isBefore(endsAt(note), end);
    const isStill = [...lines.values()].every((line) => !entersWithin(line, step.at, end));
    if (!isHeld || !isStill) close(step);
    if (isHeld && isStill) run.push(step);
    else if (isHeld) run = [];
  }
  return waits;
}

/** À vive allure, les temps vont par deux ou par trois, depuis le plus lourd : aucun groupe n’enjambe un appui. */
function gathered(beats: Slot[]): Slot[] {
  const slots: Slot[] = [];
  let end = beats.length;
  while (end > 1) {
    const [size] = [2, 3]
      .filter((count) => {
        const group = beats.slice(Math.max(0, end - count), end);
        return group.length === count && group.every(({ weight }) => weight <= group[0].weight);
      })
      .sort((one, other) => beats[end - other].weight - beats[end - one].weight);
    if (!size) break;
    slots.unshift({ ...beats[end - size], to: beats[end - 1].to });
    end -= size;
  }
  return slots;
}

/** Les temps d’une attente, regroupés ou partagés selon l’allure ; seuls les derniers bougent. */
function slotsOf(run: Step[], second: number, metre: Beat[]): Slot[] {
  const seconds = run[0].length / second;
  const beats = run.map(({ at, length, beat }, rank) => ({
    from: at,
    to: run[rank + 1]?.at ?? at + length,
    weight: strengthOf(metre[beat]),
  }));
  const slots =
    seconds >= LONG_BEAT
      ? beats.flatMap(({ from, to, weight }) => [
          { from, to: (from + to) / 2, weight },
          { from: (from + to) / 2, to, weight: OFFBEAT },
        ])
      : seconds < LEAST_SLOT
        ? gathered(beats)
        : beats;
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
  const metre = placesOf(tune);
  for (const { slots, beat, endsWeak } of waitsOf(lines, steps, second, metre)) {
    if (!slots.length) continue;
    const reach = NEAR * stepAt(performance, slots[0].from).length;
    const [from, to] = [slots[0].from - reach, slots[slots.length - 1].to + reach];
    const near = notes.filter(({ start, length }) => start < to && start + length > from);
    const sung = new Set(near.map(({ height }) => pitchOf(height)));
    const linked = linkOver(lines, { slots, tonic: shifts[beat], sung, endsWeak });
    const isClear = [...(linked?.values() ?? [])]
      .flat()
      .every(
        ({ added, voice, height, start }) => !added || staysBeside(kept, voice, height, start),
      );
    if (linked && isClear) lines = linked;
  }
  const placeAt = (at: number): Place => {
    const { beat, length, at: from } = stepAt(performance, at);
    const half = length / 2;
    return {
      beat: length,
      unit: half / second < LEAST_UNIT ? length : half,
      tonic: shifts[beat],
      accent: isAccented(metre[beat]) ? from : undefined,
    };
  };
  for (const voice of [...lines.keys()].filter(isUnder).reverse())
    lines = passThrough(lines, voice, placeAt, kept);
  return { ...performance, notes: [...kept, ...[...lines.values()].flat()] };
}
