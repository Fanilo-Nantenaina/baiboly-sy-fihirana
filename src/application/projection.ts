import type { Answer } from "../domain/types";

export interface Slide {
  caption: string;
  lines: string[];
}

export function slidesOf(answer: Answer): Slide[] {
  if (answer.type === "hymn") {
    const { hymnal_name, number, stanzas, refrain } = answer.value;
    const title = `${hymnal_name} ${number}`;
    return stanzas.flatMap((stanza) => {
      const slide = { caption: `${title} · ${stanza.n}/${stanzas.length}`, lines: stanza.lines };
      return stanza.refrain_after && refrain
        ? [slide, { caption: `${title} · Fiverenana`, lines: refrain }]
        : [slide];
    });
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
