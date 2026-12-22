import type { LineBreak, Verse } from "./types";

export interface Segment {
  verse: Verse;
  text: string;
  /** Rang du premier caractère dans le verset. */
  start: number;
  opens: boolean;
  closes: boolean;
}

export interface Block {
  kind: LineBreak["kind"];
  heading?: string;
  segments: Segment[];
}

/** Regroupe les versets en paragraphes et en vers, comme dans le livre imprimé. */
export function blocksOf(verses: Verse[]): Block[] {
  const blocks: Block[] = [];
  for (const verse of verses) {
    const breaks = verse.breaks ?? [];
    const starts = breaks[0]?.at === 0 ? breaks : [{ at: 0, kind: null }, ...breaks];
    starts.forEach(({ at, kind }, index) => {
      const opens = index === 0;
      const closes = index === starts.length - 1;
      const heading = opens ? verse.heading : undefined;
      if (kind || heading || blocks.length === 0) {
        blocks.push({ kind: kind ?? "paragraph", heading, segments: [] });
      }
      const slice = verse.text.slice(at, closes ? undefined : starts[index + 1].at);
      const text = slice.trim();
      const start = at + slice.indexOf(text);
      blocks[blocks.length - 1].segments.push({ verse, text, start, opens, closes });
    });
  }
  return blocks;
}

export interface Section {
  heading?: string;
  blocks: Block[];
}

/** Un résumé du livre ouvre une section, qui court jusqu’au suivant. */
export function sectionsOf(blocks: Block[]): Section[] {
  const sections: Section[] = [];
  for (const block of blocks) {
    const { heading } = block;
    if (heading || sections.length === 0) sections.push({ heading, blocks: [] });
    sections[sections.length - 1].blocks.push(block);
  }
  return sections;
}
