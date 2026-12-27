import type { Answer } from "../domain/types";

export interface Slide {
  /** Ce que l’on suit : « 2 », « 16 » ; un refrain n’a pas de numéro. */
  number?: string;
  lines: string[];
  refrain?: boolean;
}

export interface Slideshow {
  name: string;
  mark: string;
  slides: Slide[];
}

function hymnSlides({
  stanzas,
  refrain,
  refrain_first,
}: Extract<Answer, { type: "hymn" }>["value"]) {
  const chorus: Slide[] = refrain ? [{ lines: refrain, refrain: true }] : [];
  const verses = stanzas.flatMap(({ n, lines, refrain_after }): Slide[] => [
    { number: n > 0 ? String(n) : undefined, lines },
    ...(refrain_after ? chorus : []),
  ]);
  return refrain_first ? [...chorus, ...verses] : verses;
}

export function slideshowsOf(answer: Answer): Slideshow[] {
  if (answer.type === "hymn") {
    const { hymnal_name: name, mark } = answer.value;
    return [{ name, mark, slides: hymnSlides(answer.value) }];
  }
  if (answer.type !== "passages") return [];
  return answer.value.map(({ book_name, label, verses }) => ({
    name: book_name,
    mark: label.slice(book_name.length + 1),
    slides: verses.map(({ n, text }) => ({ number: String(n), lines: [text] })),
  }));
}

/** Au-dessous de cette part du corps commun, un long texte ne réduit que lui-même. */
const TOLERANCE = 0.72;

/** Un même corps d’une diapositive à l’autre : la plus longue décide, sauf si elle est seule à l’être. */
export function commonSize(fitting: number[]): number {
  const sorted = [...fitting].sort((a, b) => a - b);
  const usual = sorted[Math.floor(sorted.length / 4)];
  return sorted[0] >= usual * TOLERANCE ? sorted[0] : usual;
}
