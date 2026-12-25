import type { Entry } from "../../domain/types";
import type { Location } from "./model";

/** « Jaona 3:16-17 » s’ouvre dans son chapitre, sur son premier verset. */
export function verseLocation({ query }: Entry): Location {
  const [, chapter, verse] = /^(.+):(\d+)/.exec(query) ?? [];
  return chapter ? { tab: "ask", query: chapter, focus: Number(verse) } : { tab: "ask", query };
}
