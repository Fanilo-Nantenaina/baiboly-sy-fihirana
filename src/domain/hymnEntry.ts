import type { Entry } from "./types";

export interface HymnRef {
  hymnal: string;
  mark: string;
}

/** Les requêtes canoniques de chant ont la forme « ffpm 452 » ou « vh 123b ». */
export function hymnRefOf({ query }: Entry): HymnRef | null {
  const match = /^([a-z]+) (\d+[a-z]?)$/.exec(query);
  return match ? { hymnal: match[1], mark: match[2] } : null;
}

export const isIn = (hymnals: string[], entry: Entry) => {
  const ref = hymnRefOf(entry);
  return !ref || hymnals.includes(ref.hymnal);
};
