import type { PassageLink } from "./types";

export interface LinkedText {
  text: string;
  query?: string;
}

/** Découpe `text`, qui commence au caractère `start` du verset, autour de ses renvois. */
export function splitLinks(text: string, links: PassageLink[], start = 0): LinkedText[] {
  const parts: LinkedText[] = [];
  let position = 0;
  for (const { at, len, query } of links) {
    const from = at - start;
    if (from < position || from + len > text.length) continue;
    if (from > position) parts.push({ text: text.slice(position, from) });
    parts.push({ text: text.slice(from, from + len), query });
    position = from + len;
  }
  if (position < text.length) parts.push({ text: text.slice(position) });
  return parts;
}
