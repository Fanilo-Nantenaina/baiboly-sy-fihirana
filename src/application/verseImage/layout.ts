export interface Layout {
  size: number;
  lines: string[];
}

/** Largeur d’un texte écrit dans une taille donnée. */
export type Measure = (text: string, size: number) => number;

interface Frame {
  width: number;
  height: number;
  largest: number;
  smallest: number;
  /** Interligne, en part de la taille. */
  leading: number;
}

function wrap(line: string, fits: (text: string) => boolean): string[] {
  const rows: string[] = [];
  for (const word of line.split(" ")) {
    const row = rows.at(-1);
    const longer = `${row} ${word}`;
    if (row !== undefined && fits(longer)) rows[rows.length - 1] = longer;
    else rows.push(word);
  }
  return rows;
}

/** La plus grande écriture qui tient dans le cadre ; `null` si le texte est trop long. */
export function fitText(lines: string[], frame: Frame, measure: Measure): Layout | null {
  for (let size = frame.largest; size >= frame.smallest; size -= 2) {
    const fits = (text: string) => measure(text, size) <= frame.width;
    const rows = lines.flatMap((line) => wrap(line, fits));
    const high = rows.length * size * frame.leading;
    if (high <= frame.height && rows.every(fits)) return { size, lines: rows };
  }
  return null;
}
