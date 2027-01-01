import type { Rite } from "./types";

export interface RiteGroup {
  title: string;
  rites: Rite[];
}

/** Les ordres que l’on nomme un par un ; les cérémonies groupées s’annoncent ensemble. */
export const loneRitesOf = (rites: Rite[]) => rites.filter(({ group }) => group === undefined);

/** Les cérémonies sous le titre que le livre leur donne, dans son ordre ; celles qui n’en ont pas vont au menu. */
export function riteGroupsOf(rites: Rite[]): RiteGroup[] {
  const groups = new Map<string, Rite[]>();
  for (const rite of rites) {
    if (rite.group === undefined) continue;
    groups.set(rite.group, [...(groups.get(rite.group) ?? []), rite]);
  }
  return [...groups].map(([title, rites]) => ({ title, rites }));
}
