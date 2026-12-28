import type { Tune } from "./score";

/** La taille de mesure la plus fréquente, quand la fiche ne dit pas la sienne. */
function usualSize({ groups }: Tune): number {
  const counts = new Map<number, number>();
  for (const { beats } of groups.flatMap(({ bars }) => bars))
    counts.set(beats.length, (counts.get(beats.length) ?? 0) + 1);
  return [...counts].sort(([, one], [, other]) => other - one)[0]?.[0] ?? 0;
}

/** Les temps d’une mesure entière, groupe par groupe. */
export function sizesOf(tune: Tune): number[] {
  let size = parseInt(tune.time) || usualSize(tune);
  return tune.groups.map(({ time }) => (size = time ? parseInt(time) : size));
}
