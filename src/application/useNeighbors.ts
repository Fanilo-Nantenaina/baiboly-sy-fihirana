import { prayerQuery } from "../domain/prayers";
import type { Answer, Entry } from "../domain/types";
import { api } from "../infrastructure/api";
import type { Words } from "./language/catalogs";
import { useWords } from "./language/store";
import type { Location } from "./navigation/model";
import { useAsync } from "./useAsync";

export interface Neighbor {
  label: string;
  name: string;
  current: boolean;
  target: Location;
}

export interface Neighborhood {
  title: string;
  items: Neighbor[];
}

function shortLabel({ label }: Entry): string {
  return label.replace(/^(Fihirana|Hira) /, "");
}

async function load(
  location: Location,
  answer: Answer,
  words: Words,
): Promise<Neighborhood | null> {
  const { sequence, ...page } = location;
  if (sequence) {
    return {
      title: sequence.title ?? words.pages.collections,
      items: sequence.entries.map((entry, position) => ({
        label: shortLabel(entry),
        name: entry.label,
        current: position === sequence.position,
        target: { ...page, query: entry.query, sequence: { ...sequence, position } },
      })),
    };
  }
  if (answer.type === "hymn") {
    const { hymnal, hymnal_name, number } = answer.value;
    const index = await api.hymnIndex(hymnal);
    return {
      title: hymnal_name,
      items: index.map((hymn) => ({
        label: hymn.mark,
        name: `${hymn.mark}. ${hymn.first_line}`,
        current: hymn.number === number,
        target: { ...page, query: `${hymnal} ${hymn.mark}` },
      })),
    };
  }
  if (answer.type === "prayer") {
    const { church, id, group } = answer.value;
    const prayers = (await api.prayers(church)).flatMap(({ prayers }) => prayers);
    return {
      title: group,
      items: prayers.map((prayer) => ({
        label: prayer.title,
        name: prayer.title,
        current: prayer.id === id,
        target: { ...page, query: prayerQuery(church, prayer) },
      })),
    };
  }
  if (answer.type !== "passages" || answer.value.length !== 1) return null;
  const [passage] = answer.value;
  const book = (await api.books()).find(({ id }) => id === passage.book);
  if (!book) return null;
  return {
    title: book.name,
    items: Array.from({ length: book.chapters }, (_, index) => index + 1).map((chapter) => ({
      label: String(chapter),
      name: words.bible.chapterShort(chapter),
      current: chapter === passage.chapter,
      target: {
        ...page,
        chapter: undefined,
        focus: undefined,
        book: book.id,
        query: `${book.name} ${chapter}`,
      },
    })),
  };
}

export function useNeighbors(location: Location, answer: Answer | undefined): Neighborhood | null {
  const words = useWords();
  const neighborhood = useAsync(
    () => (answer ? load(location, answer, words) : Promise.resolve(null)),
    [answer, words],
  );
  return neighborhood.data ?? null;
}
