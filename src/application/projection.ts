import type { Answer } from "../domain/types";

export interface Slide {
  caption: string;
  lines: string[];
}

export function slidesOf(answer: Answer): Slide[] {
  if (answer.type === "hymn") {
    const { hymnal_name, mark, stanzas, refrain, refrain_first } = answer.value;
    const title = `${hymnal_name} ${mark}`;
    const chorus = refrain ? [{ caption: `${title} · Fiverenana`, lines: refrain }] : [];
    const verses = stanzas.flatMap(({ lines, refrain_after }, index) => [
      { caption: `${title} · ${index + 1}/${stanzas.length}`, lines },
      ...(refrain_after ? chorus : []),
    ]);
    return refrain_first ? [...chorus, ...verses] : verses;
  }
  if (answer.type === "passages") {
    return answer.value.flatMap(({ book_name, verses }) =>
      verses.map((verse) => ({
        caption: `${book_name} ${verse.chapter}:${verse.n}`,
        lines: [verse.text],
      })),
    );
  }
  return [];
}
