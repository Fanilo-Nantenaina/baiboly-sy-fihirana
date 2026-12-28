import { voiceNames } from "../domain/liturgy";
import { spoken } from "../domain/prayers";
import type { Answer, Hymn, Profile, ReadPrayer } from "../domain/types";

const LINES_PER_SLIDE = 6;

export interface Slide {
  /** Ce que l’on suit : « 2 », « 16 ». */
  number?: string;
  /** À défaut de numéro : « Fiverenana », ou celui qui parle. */
  label?: string;
  lines: string[];
}

export interface Slideshow {
  name: string;
  mark: string;
  slides: Slide[];
}

function hymnSlides({ stanzas, refrain, refrain_first }: Hymn, chorusName: string) {
  const chorus: Slide[] = refrain ? [{ lines: refrain, label: chorusName }] : [];
  const verses = stanzas.flatMap(({ n, lines, refrain_after }): Slide[] => [
    { number: n > 0 ? String(n) : undefined, lines },
    ...(refrain_after ? chorus : []),
  ]);
  return refrain_first ? [...chorus, ...verses] : verses;
}

/** Un long paragraphe se partage en diapositives de même longueur. */
function shared(lines: string[]): string[][] {
  const count = Math.ceil(lines.length / LINES_PER_SLIDE);
  const size = Math.ceil(lines.length / count);
  return Array.from({ length: count }, (_, at) => lines.slice(at * size, (at + 1) * size));
}

function prayerSlides(prayer: ReadPrayer, profiles: Profile[]): Slide[] {
  const voices = profiles.find(({ id }) => id === prayer.church)?.liturgy;
  return spoken(prayer).flatMap(({ voice, lines }) => {
    const label = voices && voice !== "prayer" ? voiceNames(voices)[voice] : undefined;
    return shared(lines).map((lines) => ({ label, lines }));
  });
}

/** `chorusName` : comment l’interface nomme le refrain. */
export function slideshowsOf(
  answer: Answer,
  chorusName: string,
  profiles: Profile[] = [],
): Slideshow[] {
  if (answer.type === "hymn") {
    const { hymnal_name: name, mark } = answer.value;
    return [{ name, mark, slides: hymnSlides(answer.value, chorusName) }];
  }
  if (answer.type === "prayer") {
    const { title: name, subtitle: mark = "" } = answer.value;
    return [{ name, mark, slides: prayerSlides(answer.value, profiles) }];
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
