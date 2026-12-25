import { useState } from "react";
import { readStored, writeStored } from "../../infrastructure/storage";
import { NOTHING_PREPARED, remember, type Preparation, type Preparations } from "./model";

const STORAGE_KEY = "baiboly.worship";

/** Chants et formule choisis pour un culte, retrouvés si l’app est fermée entre-temps. */
export function usePreparation(key: string) {
  const [all, setAll] = useState<Preparations>(() => readStored(STORAGE_KEY) ?? {});
  const preparation = all[key] ?? NOTHING_PREPARED;
  const prepare = (patch: Partial<Preparation>) => {
    const next = remember(all, key, { ...preparation, ...patch });
    setAll(next);
    writeStored(STORAGE_KEY, next);
  };
  return { preparation, prepare };
}
