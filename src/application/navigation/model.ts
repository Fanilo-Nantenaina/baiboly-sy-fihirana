import type { Entry } from "../../domain/types";

export type Tab = "ask" | "bible" | "hymns" | "sunday" | "liturgy" | "settings";

/** Suite d’entrées parcourue par balayage, par exemple les chants d’une liste. */
export interface Sequence {
  entries: Entry[];
  position: number;
  /** Nom de la suite ; « Lisitra » à défaut. */
  title?: string;
}

/** Page où l’on se trouve dans un onglet ; `query` y ouvre une lecture. */
interface Place {
  book?: string;
  /** Chapitre dont on choisit les versets. */
  chapter?: number;
  hymnal?: string;
  collection?: number;
  plan?: true;
  annotations?: true;
  /** Jour à montrer dans le périkopa, « 2027-12-25 ». */
  date?: string;
  /** Jour du culte suivi pas à pas. */
  service?: string;
}

export interface Location extends Place {
  tab: Tab;
  query?: string;
  /** Verset à retrouver dans le chapitre ouvert. */
  focus?: number;
  sequence?: Sequence;
}

const PLACES: (keyof Place)[] = [
  "book",
  "chapter",
  "hymnal",
  "collection",
  "plan",
  "annotations",
  "date",
  "service",
];

export interface NavigationState {
  current: Location;
  previous?: Location;
  byTab: Partial<Record<Tab, Location>>;
}

export const HOME: Location = { tab: "ask" };

export function opened(tab: Tab): NavigationState {
  const location = { tab };
  return { current: location, byTab: { [tab]: location } };
}

export const INITIAL = opened(HOME.tab);

export function move(state: NavigationState, to: Location, previous?: Location): NavigationState {
  return { current: to, previous, byTab: { ...state.byTab, [to.tab]: to } };
}

export function isRoot(location: Location): boolean {
  return location.query === undefined && PLACES.every((place) => location[place] === undefined);
}

export function parentOf({ tab, query, focus, sequence, chapter, ...place }: Location): Location {
  if (query !== undefined) {
    return chapter === undefined ? { tab, ...place } : { tab, ...place, chapter };
  }
  return chapter !== undefined ? { tab, ...place } : { tab };
}

/** Un nouvel appui sur l’onglet actif ramène à sa racine. */
export function tabTarget(state: NavigationState, tab: Tab): Location {
  return tab === state.current.tab ? { tab } : (state.byTab[tab] ?? { tab });
}

export function sameLocation(a: Location, b: Location): boolean {
  return (
    a.tab === b.tab &&
    a.query === b.query &&
    PLACES.every((place) => a[place] === b[place]) &&
    a.sequence?.position === b.sequence?.position
  );
}

export function stepInSequence(location: Location, step: -1 | 1): Location | null {
  const { sequence } = location;
  const position = (sequence?.position ?? 0) + step;
  const entry = sequence?.entries[position];
  if (!sequence || !entry) return null;
  return {
    ...location,
    focus: undefined,
    query: entry.query,
    sequence: { ...sequence, position },
  };
}
