import { readStored, writeIfPossible } from "../../infrastructure/storage";
import { opened, type Location, type NavigationState, type Tab } from "./model";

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

export const readSession = () => readStored<Session>(STORAGE_KEY);

export const writeSession = (state: NavigationState) =>
  writeIfPossible(STORAGE_KEY, sessionOf(state, Date.now()));
