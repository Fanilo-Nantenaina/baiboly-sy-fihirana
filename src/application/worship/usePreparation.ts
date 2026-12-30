import { useState } from "react";
import { readStored, writeStored } from "../../infrastructure/storage";
import {
  arePreparations,
  NOTHING_PREPARED,
  remember,
  WORSHIP_KEY,
  type Preparation,
  type Preparations,
} from "./model";

/** Chants et formule choisis pour un culte, retrouvés si l’app est fermée entre-temps. */
export function usePreparation(key: string) {
  const [all, setAll] = useState<Preparations>(
    () => readStored(WORSHIP_KEY, arePreparations) ?? {},
  );
  const preparation = all[key] ?? NOTHING_PREPARED;
  const prepare = (patch: Partial<Preparation>) => {
    const next = remember(all, key, { ...preparation, ...patch });
    setAll(next);
    writeStored(WORSHIP_KEY, next);
  };
  return { preparation, prepare };
}
