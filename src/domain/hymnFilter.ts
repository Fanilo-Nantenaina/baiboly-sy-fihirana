import { plain } from "./text";
import type { HymnSummary } from "./types";

/** Ce que la liste montre d’un chant le fait retrouver : son numéro, son premier vers, son auteur. */
export function hymnsMatching(index: HymnSummary[], asked: string): HymnSummary[] {
  const term = plain(asked.trim());
  return index.filter(
    ({ mark, first_line, author }) =>
      mark.startsWith(term) ||
      plain(first_line).includes(term) ||
      plain(author ?? "").includes(term),
  );
}
