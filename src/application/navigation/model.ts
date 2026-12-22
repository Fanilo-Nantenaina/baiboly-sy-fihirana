import type { Entry } from "../../domain/types";

export type Tab = "ask" | "bible" | "hymns" | "sunday" | "liturgy" | "settings";

/** Suite d’entrées parcourue par balayage, par exemple les chants d’une liste. */
export interface Sequence {
  entries: Entry[];
  position: number;
}

export interface Location {
  tab: Tab;
  book?: string;
  hymnal?: string;
  query?: string;
  collection?: number;
  /** Page du plan de lecture, ou lecture ouverte depuis celui-ci. */
  plan?: true;
  sequence?: Sequence;
}

export interface NavigationState {
  current: Location;
  previous?: Location;
  byTab: Partial<Record<Tab, Location>>;
}

export const HOME: Location = { tab: "ask" };

export const INITIAL: NavigationState = { current: HOME, byTab: { ask: HOME } };

export function move(state: NavigationState, to: Location, previous?: Location): NavigationState {
  return { current: to, previous, byTab: { ...state.byTab, [to.tab]: to } };
}

export function isRoot({ book, hymnal, query, collection, plan }: Location): boolean {
  return [book, hymnal, query, collection, plan].every((part) => part === undefined);
}

export function parentOf(location: Location): Location {
  const { tab, book, hymnal, query, collection, plan } = location;
  if (query !== undefined && plan) return { tab, plan };
  if (query !== undefined && book !== undefined) return { tab, book };
  if (query !== undefined && hymnal !== undefined) return { tab, hymnal };
  if (query !== undefined && collection !== undefined) return { tab, collection };
  return { tab };
}

/** Un nouvel appui sur l’onglet actif ramène à sa racine. */
export function tabTarget(state: NavigationState, tab: Tab): Location {
  return tab === state.current.tab ? { tab } : (state.byTab[tab] ?? { tab });
}

export function sameLocation(a: Location, b: Location): boolean {
  return (
    a.tab === b.tab &&
    a.book === b.book &&
    a.hymnal === b.hymnal &&
    a.query === b.query &&
    a.collection === b.collection &&
    a.plan === b.plan &&
    a.sequence?.position === b.sequence?.position
  );
}

export function stepInSequence(location: Location, step: -1 | 1): Location | null {
  const { sequence } = location;
  const position = (sequence?.position ?? 0) + step;
  const entry = sequence?.entries[position];
  if (!sequence || !entry) return null;
  return { ...location, query: entry.query, sequence: { ...sequence, position } };
}
