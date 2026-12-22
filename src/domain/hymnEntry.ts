import type { Entry } from "./types";

export interface HymnRef {
  hymnal: string;
  number: number;
}

/** Les requêtes canoniques de chant ont la forme « ffpm 452 » (identifiant de recueil en minuscules). */
export function hymnRefOf({ query }: Entry): HymnRef | null {
  const match = /^([a-z]+) (\d+)$/.exec(query);
  return match ? { hymnal: match[1], number: Number(match[2]) } : null;
}
