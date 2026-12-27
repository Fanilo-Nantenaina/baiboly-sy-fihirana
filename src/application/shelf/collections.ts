import type { Collection, Entry } from "../../domain/types";
import type { Location } from "../navigation/model";

export const placeOf = (collection: number): Location => ({
  tab: "menu",
  page: "collections",
  collection,
});

export function append(collection: Collection, entry: Entry): Collection {
  if (collection.entries.some((e) => e.query === entry.query)) return collection;
  return { ...collection, entries: [...collection.entries, entry] };
}

export function removeAt(collection: Collection, index: number): Collection {
  return { ...collection, entries: collection.entries.filter((_, i) => i !== index) };
}

export function shift(collection: Collection, index: number, step: -1 | 1): Collection {
  const target = index + step;
  if (target < 0 || target >= collection.entries.length) return collection;
  const entries = [...collection.entries];
  [entries[index], entries[target]] = [entries[target], entries[index]];
  return { ...collection, entries };
}
