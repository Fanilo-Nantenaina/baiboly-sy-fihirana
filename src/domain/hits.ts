import type { Hit } from "./types";

/** Résultats qui se suivent sous un même titre. */
export interface HitSection {
  title: string;
  hits: Hit[];
}

/** « I Jaona 4:18 » est dans « I Jaona ». */
export const bookOf = ({ label }: Hit) => label.slice(0, label.lastIndexOf(" "));

/** Un titre à chaque changement, dans l’ordre reçu. */
export function sectionsOf(hits: Hit[], titleOf: (hit: Hit) => string): HitSection[] {
  const sections: HitSection[] = [];
  for (const hit of hits) {
    const title = titleOf(hit);
    const last = sections.at(-1);
    if (last?.title === title) last.hits.push(hit);
    else sections.push({ title, hits: [hit] });
  }
  return sections;
}
