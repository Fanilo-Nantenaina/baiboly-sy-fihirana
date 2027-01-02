import { plain } from "./text";
import type { HymnSummary } from "./types";

/** « Jesosy » et « Jesoa » se cherchent l’un pour l’autre. */
const sought = (text: string) => plain(text).replace(/jesos[yi]?/g, "jesoa");

/** Ce que la liste montre d’un chant le fait retrouver : son numéro, son premier vers, son auteur. */
export function hymnsMatching(index: HymnSummary[], asked: string): HymnSummary[] {
  const term = sought(asked.trim());
  return index.filter(
    ({ mark, first_line, author }) =>
      mark.startsWith(term) ||
      sought(first_line).includes(term) ||
      plain(author ?? "").includes(term),
  );
}
