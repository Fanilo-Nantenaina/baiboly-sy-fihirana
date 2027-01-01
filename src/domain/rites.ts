import type { Rite } from "./types";

export interface RiteGroup {
  title: string;
  rites: Rite[];
}

/** Les cérémonies sous le titre que le livre leur donne, dans son ordre. */
export function riteGroupsOf(rites: Rite[]): RiteGroup[] {
  const groups = new Map<string, Rite[]>();
  for (const rite of rites) {
    groups.set(rite.group, [...(groups.get(rite.group) ?? []), rite]);
  }
  return [...groups].map(([title, rites]) => ({ title, rites }));
}
