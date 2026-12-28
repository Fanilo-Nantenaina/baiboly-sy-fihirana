import { sizesOf } from "./metre";
import type { Tune } from "./score";

/** Temps par minute que suggère l’indication de l’auteur. */
const PACES: [RegExp, number][] = [
  [/largo|mitaraina/i, 56],
  [/miadana be|miadana dia miadana|mangingina|mitalaho|mieritreritra|vavaka/i, 60],
  [/miadanadana|miadankadana|milamin|moramora|malefa|milanto|andante/i, 76],
  [/miadana|matotra|matomatotra/i, 68],
  [/faingampai|mientanentana|marisidrisika|mavitribitrika|faly/i, 100],
  [/faingana|marisi|mavitrika|vonona|manainga|kinga|allegro/i, 112],
  [/moderato|antonon/i, 88],
];
/** « P=80 » : le métronome de l’auteur l’emporte sur ses mots. */
const METRONOME = /\b[PM] ?= ?(\d{2,3})/;
const USUAL_PACE = 84;
/** Une mesure en six écrit des temps plus courts. */
const PACE_IN_SIX = 1.6;

const isInSix = (beats: number) => beats >= 6 && beats % 3 === 0;

/** Temps par minute d’un air ou d’une de ses parties ; `beats` compte ceux de sa mesure. */
export function paceOf(mood: string, beats: number): number {
  const marked = METRONOME.exec(mood);
  if (marked) return Number(marked[1]);
  const pace = PACES.find(([words]) => words.test(mood))?.[1] ?? USUAL_PACE;
  return isInSix(beats) ? pace * PACE_IN_SIX : pace;
}

/** L’allure de chaque groupe : une partie sans indication garde celle d’avant. */
export function pacesOf(tune: Tune): number[] {
  const sizes = sizesOf(tune);
  let mood = tune.mood;
  return tune.groups.map((group, index) => {
    mood = group.mood ?? mood;
    return paceOf(mood, sizes[index]);
  });
}
