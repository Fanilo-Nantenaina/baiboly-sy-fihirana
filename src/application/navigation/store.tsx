import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { crossfade } from "../appearance/reveal";
import { today, toInputDate } from "../calendar";
import {
  HOME,
  INITIAL,
  isDetour,
  isRoot,
  move,
  parentOf,
  sameLocation,
  tabTarget,
  type Location,
  type NavigationState,
  type Sequence,
  type Tab,
} from "./model";
import { readSession, resumed, writeSession } from "./session";

interface Navigation {
  state: NavigationState;
  go: (to: Location) => void;
  /** Remplace la page courante : balayage entre chapitres ou chants. */
  replace: (to: Location) => void;
  show: (tab: Tab) => void;
  open: (query: string, sequence?: Sequence) => void;
  up: () => void;
  /** Oublie les pages laissées dans les autres onglets. */
  forget: () => void;
  /** Tant qu’une surcouche est ouverte, « retour » la ferme au lieu de changer de page. */
  guard: (close: () => void) => () => void;
}

interface HistoryEntry {
  location: Location;
  previous?: Location;
}

const NavigationContext = createContext<Navigation | null>(null);

interface NavigationProviderProps {
  /** Onglet montré à l’ouverture, selon celui où l’on était. */
  start: (last?: Tab) => Tab;
  children: ReactNode;
}

const resume = (start: NavigationProviderProps["start"]) =>
  resumed(readSession(), { now: Date.now(), today: toInputDate(today()) }, start);

/** Une lecture ouverte à nouveau commence en haut. */
const visited = (to: Location): Location =>
  to.query === undefined ? to : { ...to, visit: Date.now() };

export function NavigationProvider({ start, children }: NavigationProviderProps) {
  const [state, setState] = useState(() => resume(start));
  const latest = useRef(state);
  const guards = useRef<(() => void)[]>([]);

  const commit = useCallback((to: Location, previous?: Location) => {
    latest.current = move(latest.current, to, previous);
    setState(latest.current);
    writeSession(latest.current);
  }, []);

  useEffect(() => {
    const { current } = latest.current;
    if (!isRoot(current)) history.replaceState({ location: HOME } satisfies HistoryEntry, "");
    const enter = isRoot(current) ? "replaceState" : "pushState";
    history[enter]({ location: latest.current.current } satisfies HistoryEntry, "");
    const onPop = (event: PopStateEvent) => {
      const entry = event.state as HistoryEntry | null;
      const close = guards.current.at(-1);
      if (close) {
        const { current: location, previous } = latest.current;
        history.pushState({ location, previous } satisfies HistoryEntry, "");
        close();
      } else if (entry) crossfade(() => commit(entry.location, entry.previous));
    };
    const onLeave = () => document.hidden && writeSession(latest.current);
    addEventListener("popstate", onPop);
    document.addEventListener("visibilitychange", onLeave);
    return () => {
      removeEventListener("popstate", onPop);
      document.removeEventListener("visibilitychange", onLeave);
    };
  }, [commit]);

  const navigation = useMemo<Navigation>(() => {
    const travel = (to: Location) => {
      const previous = latest.current.current;
      if (sameLocation(previous, to)) return;
      history.pushState({ location: to, previous } satisfies HistoryEntry, "");
      crossfade(() => commit(to, previous));
    };
    const go = (to: Location) => travel(visited(to));
    const replace = (to: Location) => {
      const { previous } = latest.current;
      history.replaceState({ location: to, previous } satisfies HistoryEntry, "");
      commit(to, previous);
    };
    return {
      state,
      go,
      replace,
      show: (tab) => travel(tabTarget(latest.current, tab)),
      open: (query, sequence) => go({ tab: "ask", query, sequence }),
      up: () => {
        const { current, previous } = latest.current;
        if (previous && (previous.tab === current.tab || isDetour(current))) history.back();
        else crossfade(() => replace(isRoot(current) ? HOME : parentOf(current)));
      },
      forget: () => {
        const { current } = latest.current;
        latest.current = move(INITIAL, current);
        setState(latest.current);
        writeSession(latest.current);
      },
      guard: (close) => {
        guards.current.push(close);
        return () => {
          guards.current = guards.current.filter((other) => other !== close);
        };
      },
    };
  }, [state, commit]);

  return <NavigationContext.Provider value={navigation}>{children}</NavigationContext.Provider>;
}

export function useNavigation(): Navigation {
  const navigation = useContext(NavigationContext);
  if (!navigation) throw new Error("NavigationProvider missing");
  return navigation;
}

export function useTabLocation(tab: Tab): Location {
  return useNavigation().state.byTab[tab] ?? { tab };
}

export function useBackGuard(active: boolean, close: () => void) {
  const { guard } = useNavigation();
  const latest = useRef(close);
  latest.current = close;
  useEffect(() => (active ? guard(() => latest.current()) : undefined), [active]);
}
