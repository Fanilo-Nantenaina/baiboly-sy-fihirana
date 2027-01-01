import { isList, isRecord } from "../../domain/shape";
import type { Entry } from "../../domain/types";
import type { NoticeId } from "../about/notices";

export const TABS = ["ask", "bible", "hymns", "sunday", "liturgy", "menu"] as const;

export type Tab = (typeof TABS)[number];

/** Pages que le menu ouvre de partout. */
export const MENU_ENTRIES = [
  "lectionary",
  "prayers",
  "rites",
  "plan",
  "history",
  "favorites",
  "collections",
  "annotations",
  "settings",
  "update",
  "about",
] as const;

export type MenuEntry = (typeof MENU_ENTRIES)[number];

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
  page?: MenuEntry;
  collection?: number;
  /** Cérémonie de l’Église, hors du culte. */
  rite?: string;
  /** Ce que la page « Momba ny app » détaille. */
  notice?: NoticeId;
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
  /** Distingue deux ouvertures d’une même lecture : la seconde commence en haut. */
  visit?: number;
}

const PLACES: (keyof Place)[] = [
  "book",
  "chapter",
  "hymnal",
  "page",
  "collection",
  "rite",
  "notice",
  "date",
  "service",
];

const isMaybe = (value: unknown, kind: string) => value === undefined || typeof value === kind;

/** Une page que cette version de l’app sait ouvrir. */
export function isLocation(stored: unknown): stored is Location {
  if (!isRecord(stored)) return false;
  const { tab, page, query, service, date, sequence } = stored;
  return (
    TABS.some((known) => known === tab) &&
    (page === undefined || MENU_ENTRIES.some((known) => known === page)) &&
    [query, service, date].every((text) => isMaybe(text, "string")) &&
    (sequence === undefined || (isRecord(sequence) && isList(sequence.entries)))
  );
}

export interface NavigationState {
  current: Location;
  previous?: Location;
  byTab: Partial<Record<Tab, Location>>;
}

export const HOME: Location = { tab: "ask" };

/** Les Réglages, seule page qui reste en place quand on y change d’Église. */
export const choosesChurch = ({ tab, page = "settings", query, collection, rite }: Location) =>
  tab === "menu" &&
  page === "settings" &&
  query === undefined &&
  collection === undefined &&
  rite === undefined;

/** L’onglet s’ouvre où on l’a laissé. */
export function opened(tab: Tab, places: NavigationState["byTab"] = {}): NavigationState {
  const location = places[tab] ?? { tab };
  return { current: location, byTab: { ...places, [tab]: location } };
}

export const INITIAL = opened(HOME.tab);

export function move(state: NavigationState, to: Location, previous?: Location): NavigationState {
  return { current: to, previous, byTab: { ...state.byTab, [to.tab]: to } };
}

export function isRoot(location: Location): boolean {
  return location.query === undefined && PLACES.every((place) => location[place] === undefined);
}

/** On y lit ou on y suit un office : la barre se fait petite. */
export const isReading = ({ query, service, rite }: Location) =>
  [query, service, rite].some((place) => place !== undefined);

/** Un chapitre est dans son livre, une liste parmi les listes, une cérémonie parmi celles de l’Église, un avis dans « Momba ny app ». */
export function parentOf(location: Location): Location {
  const { tab, query, focus, sequence, visit, chapter, collection, notice, ...place } = location;
  if (query !== undefined) return { tab, ...place, chapter, collection };
  if ((chapter ?? collection ?? notice) !== undefined) return { tab, ...place };
  const { rite, ...list } = place;
  if (rite !== undefined && list.page !== undefined) return { tab, ...list };
  return tab === "menu" ? HOME : { tab };
}

/** Page ouverte d’un peu partout : en sortir ramène d’où l’on vient. */
export function isDetour(location: Location): boolean {
  const { tab, page, query, rite } = location;
  const isListed = page !== undefined && rite !== undefined;
  const fromMenu = tab === "menu" && query === undefined && !isListed;
  return fromMenu || isRoot(location) || location.date !== undefined;
}

/** Un nouvel appui sur l’onglet actif ramène à sa racine. */
export function tabTarget(state: NavigationState, tab: Tab): Location {
  if (tab === state.current.tab) return { tab };
  return state.byTab[tab] ?? { tab };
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
