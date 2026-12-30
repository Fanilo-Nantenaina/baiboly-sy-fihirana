import type { Answer, Entry, Quote, Reply, Scope, VerseId } from "../../domain/types";
import { api } from "../../infrastructure/api";
import { useAllArrived } from "../useArrivals";
import { useAsync } from "../useAsync";

export const useBooks = () => useAsync(() => api.books(), []);

export const useHymnals = () => useAsync(() => api.hymnals(), []);

export const useHymnIndex = (hymnal: string) => useAsync(() => api.hymnIndex(hymnal), [hymnal]);

export const usePrayers = (church: string) => useAsync(() => api.prayers(church), [church]);

/** La réponse se complète quand les derniers textes arrivent. */
export function useReply(query: string, scope?: Scope) {
  const allArrived = useAllArrived();
  return useAsync(() => api.ask(query, scope), [query, allArrived]);
}

const useOptional = (query: string | null | undefined, scope: Scope): Reply | null | undefined =>
  useAsync(() => (query ? api.ask(query, scope) : Promise.resolve(null)), [query]).data;

export function useHymn(query: string | null | undefined) {
  const answer = useOptional(query, "hymns")?.answer;
  return answer?.type === "hymn" ? answer.value : null;
}

export function usePassages(query: string | null) {
  const reply = useOptional(query, "bible");
  const answer = reply?.answer;
  return { label: reply?.entry?.label, passages: answer?.type === "passages" ? answer.value : [] };
}

/** Un chant, ou tous ceux du tableau dans l’ordre. */
export async function hymnsOf(input: string): Promise<Entry[]> {
  const { answer, entry } = await api.ask(input, "hymns");
  if (answer.type === "board") return answer.value.entries;
  return answer.type === "hymn" && entry ? [entry] : [];
}

export async function hymnEntries(numbers: number[]): Promise<Entry[]> {
  const replies = await Promise.all(numbers.map((number) => api.ask(String(number))));
  return replies.flatMap(({ entry }) => entry ?? []);
}

export const quote = (verses: VerseId[]): Promise<Quote> => api.quoteVerses(verses);

/** Tout ce que montre la page, prêt à envoyer. */
export function fullText(answer: Answer): Promise<string> {
  if (answer.type === "hymn") return api.quoteHymn(answer.value.hymnal, answer.value.number);
  if (answer.type === "prayer") return api.quotePrayer(answer.value.church, answer.value.id);
  const passages = answer.type === "passages" ? answer.value : [];
  const verses: VerseId[] = passages.flatMap(({ book, verses }) =>
    verses.map(({ chapter, n }) => ({ book, chapter, n })),
  );
  return quote(verses).then(({ text }) => text);
}
