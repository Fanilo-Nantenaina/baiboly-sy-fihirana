import { breathing } from "./breathing";
import { concluded, joined, settled } from "./joining";
import { sizesOf } from "./metre";
import { ornamented } from "./ornament";
import { pacesOf } from "./pace";
import { perform, type Performance } from "./performance";
import { isSolo, type Frame, type Trail, type Tune } from "./score";
import { bound, eased, fading, flowing, slowed, sustained, swelling } from "./shaping";
import { endsOnAmen } from "./underlay";

/** Un passage de la lecture, et le tour de strophes dont il fait partie. */
export interface Leg extends Performance {
  turn: number;
  /** Avec ses paroles ; sinon la musique joue seule. */
  sung: boolean;
  /** Le souffle à prendre après lui. */
  breath: number;
}

/** Le temps de reprendre son souffle entre deux strophes. */
const BREATH = 1;
/** Un passage se retient sur ses derniers temps, et la transition tout du long : un vingtième, pas plus. */
const EASE = 0.05;
const EASED_BEATS = 8;
/** Un chant sans reprise s’adoucit sur sa dernière phrase. */
const LAST_PHRASE = 16;
/** En secondes : plus courte, la transition ne laisse pas le temps de se préparer à la dernière strophe. */
const LEAST_TRANSITION = 8;
/** En secondes : plus long, ce qui se joue sans paroles fait attendre le chant. */
const MOST_PLAYED = 16;
/** En secondes : ce que dure une dernière phrase qui annonce le chant sans le retarder. */
const FITTING = 11;
/** En secondes : pour moins, la fin de l’air ne vaut pas de perdre le début de la reprise. */
const LEAST_GAIN = 2;

const lengthOf = (trail: Trail) => trail.reduce((sum, [from, to]) => sum + to - from, 0);

/** Le trajet sans ses `count` derniers temps. */
function without(trail: Trail, count: number): Trail {
  let left = lengthOf(trail) - count;
  return trail.flatMap(([from, to]): Trail => {
    const kept = Math.min(to - from, left);
    left -= Math.max(kept, 0);
    return kept > 0 ? [[from, from + kept]] : [];
  });
}

const wholeOf = ({ groups }: Tune): Trail => [
  [0, groups.flatMap(({ bars }) => bars).reduce((sum, { beats }) => sum + beats.length, 0)],
];

const covers = (trail: Trail, [from, to]: Trail[number]) =>
  trail.some(([low, high]) => low <= from && to <= high);

/** Des strophes qui se suivent ne font qu’un tour : la transition s’y place avant le dernier renvoi. */
function splitTurn(trail: Trail, transition: Trail): Trail[] {
  const before = trail.slice(0, -1);
  const last = trail.slice(-1);
  const known = transition.every((part) => covers(before, part));
  return known && lengthOf(last) >= 2 * lengthOf(transition) ? [before, last] : [trail];
}

/** Une mesure, ou deux quand elles n’ont que deux temps. */
function longestWait(tune: Tune) {
  const [size] = sizesOf(tune);
  return size < 3 ? size * 2 : size;
}

const secondsOf = (tune: Tune, trail: Trail) =>
  (perform(tune, trail).length * 60) / pacesOf(tune)[0];

/** Le trajet pris à l’un de ses temps. */
function since(trail: Trail, start: number): Trail {
  const rank = trail.findIndex(([from, to]) => from <= start && start < to);
  if (rank < 0 || (rank === 0 && trail[0][0] === start)) return trail;
  return [[start, trail[rank][1]], ...trail.slice(rank + 1)];
}

/** Trop long à son allure, un passage joué se prend à la phrase qui le ramène au plus près de la durée qui convient. */
function briefer(tune: Tune, trail: Trail, starts: number[] = []): Trail {
  if (secondsOf(tune, trail) <= MOST_PLAYED) return trail;
  const tails = starts
    .map((start) => since(trail, start))
    .filter((tail) => tail !== trail)
    .map((tail) => ({ tail, seconds: secondsOf(tune, tail) }))
    .filter(({ seconds }) => seconds >= LEAST_TRANSITION)
    .sort((one, other) => Math.abs(one.seconds - FITTING) - Math.abs(other.seconds - FITTING));
  return tails[0]?.tail ?? trail;
}

/** La transition de l’air, prise plus tôt quand elle passerait trop vite à son allure, plus tard quand elle traînerait. */
function transitionOf(tune: Tune, { transition, fuller, starts }: Frame): Trail | undefined {
  if (!transition) return transition;
  const isShort = fuller && secondsOf(tune, transition) < LEAST_TRANSITION;
  return briefer(tune, isShort ? fuller : transition, starts);
}

/** La reprise d’avance ; trop longue à son allure, elle laisse la place à la transition, si celle-ci est nettement plus brève. */
function openingOf(tune: Tune, { again, starts }: Frame, transition?: Trail): Trail | undefined {
  if (!again) return again;
  const whole = secondsOf(tune, again);
  const isLate =
    transition && whole > MOST_PLAYED && secondsOf(tune, transition) <= whole - LEAST_GAIN;
  return isLate ? transition : briefer(tune, again, starts);
}

/** Un passage avant qu’il se lie au suivant. */
interface Passage {
  played: Performance;
  turn: number;
  sung: boolean;
  /** Il va tout du long à l’allure retenue. */
  slow?: boolean;
}

/** Comment finit le dernier passage. */
type Depart = (tune: Tune, played: Performance, sung: boolean) => Performance;

/** Les passages, chacun mené au suivant ; le dernier s’éteint. */
function linked(tune: Tune, passages: Passage[], verses: number[][], depart: Depart): Leg[] {
  return passages.map(({ played, turn, sung, slow }, rank) => {
    const next = passages[rank + 1];
    const led = next ? joined(tune, played, next.played, next.sung) : depart(tune, played, sung);
    const own = slow
      ? slowed(led, EASE)
      : eased(led, Math.max(0, played.length - EASED_BEATS), EASE);
    const whole = bound(sustained(own));
    const words = sung ? verses[turn] : undefined;
    return { ...(words ? breathing(tune, whole, words) : whole), turn, sung, breath: 0 };
  });
}

/** Le dernier passage se conclut, et s’éloigne ; chanté, il garde sa force jusqu’à sa dernière phrase. */
function departing(tune: Tune, played: Performance, sung: boolean): Performance {
  const { turn, from: _, ...whole } = concluded(tune, played);
  return fading(whole, sung ? Math.max(0, turn - LAST_PHRASE) : 0, turn);
}

/** Un chant de la liturgie garde sa force jusqu’à son dernier accord, et s’y pose. */
function settling(tune: Tune, played: Performance): Performance {
  const { turn, from, ...whole } = settled(tune, played, endsOnAmen(tune));
  return fading(whole, from, turn);
}

/** Ce qui habille un passage avant qu’il se lie aux autres. */
type Adorn = (performance: Performance) => Performance;

/** Comme à l’église : une reprise d’avance, une transition avant la dernière strophe, et une fin qui s’éteint. */
function framed(
  tune: Tune,
  trails: Trail[],
  verses: number[][],
  isAdorned: boolean,
  frame: Frame,
): Leg[] {
  const { again, amen = 0 } = frame;
  const whole = frame.closing ?? frame.transition ?? again;
  const closing = whole && briefer(tune, whole, frame.starts);
  const adorn = adornerOf(tune, isAdorned);
  const read = (trail: Trail) => perform(tune, trail, isAdorned);
  const transition = transitionOf(tune, frame);
  const lead = openingOf(tune, frame, transition);
  const last = trails.length - 1;
  const turns = trails.flatMap((trail, turn) =>
    (last === 0 && transition ? splitTurn(trail, transition) : [trail]).map((own) => ({
      turn,
      trail: own,
    })),
  );
  const joining = transition && adorn(read(transition));
  const sung = turns.flatMap(({ turn, trail }, rank): Passage[] => {
    const left = turns.length - 1 - rank;
    const joins = joining && left === 1;
    const own = joins || (closing && !left) ? without(trail, amen) : trail;
    const plain = adorn(read(own));
    const isSummit = !left && turns.length > 1;
    const verse = { played: isSummit ? swelling(plain) : plain, turn, sung: true };
    return joins ? [verse, { played: joining, turn, sung: false, slow: true }] : [verse];
  });
  const opening = lead && adorn(flowing(read(lead), longestWait(tune)));
  const farewell = closing && adorn(read([...closing, ...lastOf(trails[last], amen)]));
  const passages = [
    ...(opening ? [{ played: opening, turn: 0, sung: false }] : []),
    ...sung,
    ...(farewell ? [{ played: farewell, turn: last, sung: false, slow: true }] : []),
  ];
  return linked(tune, passages, verses, departing);
}

/** Ce que l’assemblée répond pendant le culte : le chœur mène chaque vers au suivant, puis il se pose. */
const answered = (tune: Tune, trails: Trail[], verses: number[][], isAdorned: boolean) => {
  const adorn = adornerOf(tune, isAdorned);
  return linked(
    tune,
    trails.map((trail, turn) => ({
      played: adorn(perform(tune, trail, isAdorned)),
      turn,
      sung: true,
    })),
    verses,
    settling,
  );
};

/** Les derniers temps d’un trajet. */
function lastOf(trail: Trail, count: number): Trail {
  let left = count;
  const end: Trail = [];
  for (const [from, to] of [...trail].reverse()) {
    const kept = Math.min(to - from, left);
    if (kept <= 0) break;
    end.unshift([to - kept, to]);
    left -= kept;
  }
  return end;
}

/** Les strophes prennent souvent le même chemin : un passage ne s’orne qu’une fois. */
function adornerOf(tune: Tune, isAdorned: boolean): Adorn {
  if (!isAdorned) return (performance) => performance;
  const known = new Map<string, Performance>();
  return (performance) => {
    const key = performance.steps.map(({ at, beat }) => `${at}:${beat}`).join();
    const adorned = known.get(key) ?? ornamented(tune, performance);
    known.set(key, adorned);
    return adorned;
  };
}

/** Tout ce qui se joue, dans l’ordre ; `isAdorned` : les longues tenues s’ornent. À chaque tour, son chemin et les strophes qui s’y chantent. */
export function courseOf(
  tune: Tune,
  trails: (Trail | undefined)[],
  verses: number[][] = [],
  isAdorned = false,
): Leg[] {
  const paths = trails.map((trail) => trail ?? wholeOf(tune));
  if (tune.frame) return framed(tune, paths, verses, isAdorned, tune.frame);
  if (!isSolo(tune)) return answered(tune, paths, verses, isAdorned);
  /* Ce que le pasteur chante seul reste tel qu’il est écrit. */
  return paths.map((trail, turn) => ({
    ...perform(tune, trail),
    turn,
    sung: true,
    breath: BREATH,
  }));
}
