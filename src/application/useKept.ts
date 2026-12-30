import { useCallback, useState, useSyncExternalStore } from "react";
import { alike, type Accepts } from "../domain/shape";
import { readStored, writeStored } from "../infrastructure/storage";

/** Les choix faits depuis l’ouverture, communs à toutes les pièces qui les montrent. */
const chosen = new Map<string, unknown>();
const listeners = new Set<() => void>();

const follow = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

export const KEPT = "baiboly.kept.";

/** Les choix gardés viennent d’être remplacés : on les relit. */
export const forgetChosen = () => chosen.clear();

/** Choix de page retrouvé à la réouverture de l’app. */
export function useKept<T>(name: string, initial: T, accepts: Accepts = alike(initial)) {
  const key = `${KEPT}${name}`;
  const [first] = useState<T>(() => readStored<T>(key, accepts) ?? initial);
  const value = useSyncExternalStore(follow, () =>
    chosen.has(key) ? (chosen.get(key) as T) : first,
  );
  const keep = useCallback(
    (next: T) => {
      chosen.set(key, next);
      listeners.forEach((listener) => listener());
      writeStored(key, next);
    },
    [key],
  );
  return [value, keep] as const;
}
