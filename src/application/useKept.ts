import { useState } from "react";
import { readStored, writeStored } from "../infrastructure/storage";

/** Choix de page retrouvé à la réouverture de l’app. */
export function useKept<T>(name: string, initial: T) {
  const key = `baiboly.kept.${name}`;
  const [value, setValue] = useState<T>(() => readStored<T>(key) ?? initial);
  const keep = (next: T) => {
    setValue(next);
    writeStored(key, next);
  };
  return [value, keep] as const;
}
