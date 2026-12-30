import { isRecord } from "../../domain/shape";
import { readStored, writeIfPossible } from "../../infrastructure/storage";
import { isLocation, opened, TABS, type Location, type NavigationState, type Tab } from "./model";

const STORAGE_KEY = "baiboly.session";
/** Le téléphone ferme volontiers une app en veille : revenir pendant l’office n’est pas repartir. */
const SAME_SITTING_MS = 2 * 60 * 60 * 1000;

/** Ce que l’app retrouve à sa réouverture : l’onglet ouvert et la place gardée dans chacun. */
export interface Session {
  tab: Tab;
  places: Partial<Record<Tab, Location>>;
  /** Dernier signe de vie, en millisecondes. */
  at: number;
}

export interface Moment {
  now: number;
  /** « 2026-12-27 » */
  today: string;
}

/** Le verset visé à l’ouverture ne l’est plus au retour : c’est le défilement qui fait foi. */
const settled = ({ focus: _, ...place }: Location): Location => place;

export function sessionOf({ current, byTab }: NavigationState, at: number): Session {
  const places = Object.entries(byTab).map(([tab, place]) => [tab, settled(place)]);
  return { tab: current.tab, places: Object.fromEntries(places), at };
}

/**
 * Chaque onglet garde sa place, sauf un culte passé et, après une longue absence, l’accueil.
 * `start` choisit l’onglet d’ouverture selon celui où l’on était.
 */
export function resumed(
  session: Session | null,
  { now, today }: Moment,
  start: (last?: Tab) => Tab,
): NavigationState {
  if (!session) return opened(start());
  const { tab, places, at } = session;
  const { ask, ...others } = places;
  const kept = Object.fromEntries(
    Object.entries(others).filter(([, { service }]) => service === undefined || service >= today),
  );
  if (now - at < SAME_SITTING_MS) return opened(tab, { ...kept, ...(ask && { ask }) });
  return opened(start(tab), kept);
}

const isSession = (stored: unknown) =>
  isRecord(stored) &&
  isRecord(stored.places) &&
  typeof stored.at === "number" &&
  TABS.some((tab) => tab === stored.tab);

/** Une page que cette version ne connaît plus est oubliée ; les autres gardent leur place. */
export function openable({ places, ...session }: Session): Session {
  const known = Object.entries(places).filter(
    ([tab, place]) => isLocation(place) && place.tab === tab,
  );
  return { ...session, places: Object.fromEntries(known) };
}

export function readSession(): Session | null {
  const stored = readStored<Session>(STORAGE_KEY, isSession);
  return stored && openable(stored);
}

/** L’app ne s’est pas affichée là où elle reprenait : elle repartira de l’accueil. */
export const forgetSession = () => writeIfPossible(STORAGE_KEY, null);

export const writeSession = (state: NavigationState) =>
  writeIfPossible(STORAGE_KEY, sessionOf(state, Date.now()));
