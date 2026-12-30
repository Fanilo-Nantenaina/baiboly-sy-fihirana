import { isRecord } from "../../domain/shape";
import type { HymnChoices } from "../../domain/worship";
import type { Occasion } from "../../domain/types";

/** Ce que le lecteur a préparé pour un culte. */
export interface Preparation {
  /** Rang de la liturgie suivie, quand l’Église en a plusieurs. */
  service: number;
  occasion: Occasion | null;
  hymns: HymnChoices;
  /** Référence retenue, par nature de lecture, quand le livre laisse le choix. */
  texts?: Record<string, string>;
}

/** Une préparation par culte, désigné par sa date puis son Église. */
export type Preparations = Record<string, Preparation>;

export const WORSHIP_KEY = "baiboly.worship";

export const arePreparations = (stored: unknown) =>
  isRecord(stored) && Object.values(stored).every((one) => isRecord(one) && isRecord(one.hymns));

const KEPT = 12;

export const NOTHING_PREPARED: Preparation = { service: 0, occasion: null, hymns: {} };

export const worshipKey = (date: string, church: string) => `${date} ${church}`;

/** Les cultes les plus anciens sont oubliés. */
export function remember(all: Preparations, key: string, preparation: Preparation): Preparations {
  const kept = Object.entries({ ...all, [key]: preparation }).sort(([a], [b]) =>
    a.localeCompare(b),
  );
  return Object.fromEntries(kept.slice(-KEPT));
}
