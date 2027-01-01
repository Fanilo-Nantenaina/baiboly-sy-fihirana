export const HOME_BLOCKS = [
  "sunday",
  "verse",
  "devotion",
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

/** Un bloc ajouté par une mise à jour suit celui qu’il suit d’ordinaire. */
export function orderedBlocks({ order }: HomeSettings): HomeBlock[] {
  const blocks = order.filter((block) => HOME_BLOCKS.includes(block));
  HOME_BLOCKS.forEach((block, rank) => {
    if (!blocks.includes(block)) blocks.splice(blocks.indexOf(HOME_BLOCKS[rank - 1]) + 1, 0, block);
  });
  return blocks;
}

export const shownBlocks = (home: HomeSettings) =>
  orderedBlocks(home).filter((block) => !home.hidden.includes(block));

/** `listed` : les blocs parmi lesquels le lecteur le voit se déplacer. */
export function moveBlock(
  home: HomeSettings,
  block: HomeBlock,
  step: -1 | 1,
  listed = orderedBlocks(home),
): HomeSettings {
  const neighbour = listed.at(listed.indexOf(block) + step);
  const order = orderedBlocks(home);
  const [from, to] = [block, neighbour].map((place) => order.findIndex((it) => it === place));
  if (to < 0 || Math.sign(to - from) !== step) return home;
  [order[from], order[to]] = [order[to], order[from]];
  return { ...home, order };
}

export function showBlock(home: HomeSettings, block: HomeBlock, shown: boolean): HomeSettings {
  const hidden = home.hidden.filter((other) => other !== block);
  return { ...home, hidden: shown ? hidden : [...hidden, block] };
}
