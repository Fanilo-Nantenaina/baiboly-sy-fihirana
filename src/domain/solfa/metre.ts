import type { Tune } from "./score";

/** La taille de mesure la plus fréquente, quand la fiche ne dit pas la sienne. */
function usualSize({ groups }: Tune): number {
  const counts = new Map<number, number>();
  for (const { beats } of groups.flatMap(({ bars }) => bars))
    counts.set(beats.length, (counts.get(beats.length) ?? 0) + 1);
  return [...counts].sort(([, one], [, other]) => other - one)[0]?.[0] ?? 0;
}

/** Une mesure en six écrit des temps plus courts. */
export const isInSix = (beats: number) => beats >= 6 && beats % 3 === 0;

/** Ce dont la suite peut se décaler sans sortir de la mesure : deux appuis, ou la mesure entière quand ils vont par trois. */
export function spanOf(beats: number): number {
  const pulse = isInSix(beats) ? 3 : 1;
  return (beats / pulse) % 2 ? beats : 2 * pulse;
}

/** Les temps d’une mesure entière, groupe par groupe. */
export function sizesOf(tune: Tune): number[] {
  let size = parseInt(tune.time) || usualSize(tune);
  return tune.groups.map(({ time }) => (size = time ? parseInt(time) : size));
}

/** Les temps de la mesure où se trouve ce temps écrit. */
export function sizeAt(tune: Tune, beat: number): number {
  const sizes = sizesOf(tune);
  let left = beat;
  const at = tune.groups.findIndex(({ bars }) => {
    left -= bars.reduce((sum, { beats }) => sum + beats.length, 0);
    return left < 0;
  });
  return sizes[at < 0 ? sizes.length - 1 : at];
}
