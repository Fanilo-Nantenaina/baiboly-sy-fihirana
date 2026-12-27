import { hymnRefOf } from "./hymnEntry";
import type { Entry } from "./types";

export type EntryKind = "hymn" | "prayer" | "passage";

/** Une prière se demande par son Église et son nom, « fjkm apostolika » ; un passage porte toujours un nombre. */
export function kindOf(entry: Entry): EntryKind {
  if (hymnRefOf(entry)) return "hymn";
  return /^[a-z]+ [a-z-]+$/.test(entry.query) ? "prayer" : "passage";
}
