export const HOME_BLOCKS = [
  "sunday",
  "verse",
  "moments",
  "plan",
  "favorites",
  "collections",
  "annotations",
  "history",
] as const;

export type HomeBlock = (typeof HOME_BLOCKS)[number];

export interface HomeSettings {
  order: HomeBlock[];
  hidden: HomeBlock[];
}

/** Un bloc ajouté par une mise à jour prend place à la fin. */
export function orderedBlocks({ order }: HomeSettings): HomeBlock[] {
  const known = order.filter((block) => HOME_BLOCKS.includes(block));
  return [...known, ...HOME_BLOCKS.filter((block) => !known.includes(block))];
}

export const shownBlocks = (home: HomeSettings) =>
  orderedBlocks(home).filter((block) => !home.hidden.includes(block));

export function moveBlock(home: HomeSettings, block: HomeBlock, step: -1 | 1): HomeSettings {
  const order = orderedBlocks(home);
  const from = order.indexOf(block);
  const to = from + step;
  if (to < 0 || to >= order.length) return home;
  [order[from], order[to]] = [order[to], order[from]];
  return { ...home, order };
}

export function showBlock(home: HomeSettings, block: HomeBlock, shown: boolean): HomeSettings {
  const hidden = home.hidden.filter((other) => other !== block);
  return { ...home, hidden: shown ? hidden : [...hidden, block] };
}
