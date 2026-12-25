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
import {
  HOME,
  INITIAL,
  isRoot,
  move,
  opened,
  parentOf,
  sameLocation,
  tabTarget,
  type Location,
  type NavigationState,
  type Sequence,
  type Tab,
} from "./model";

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
  /** Onglet montré à l’ouverture. */
  start: Tab;
  children: ReactNode;
}

export function NavigationProvider({ start, children }: NavigationProviderProps) {
  const [state, setState] = useState(() => opened(start));
  const latest = useRef(state);
  const guards = useRef<(() => void)[]>([]);

  const commit = useCallback((to: Location, previous?: Location) => {
    latest.current = move(latest.current, to, previous);
    setState(latest.current);
  }, []);

  useEffect(() => {
    history.replaceState({ location: latest.current.current } satisfies HistoryEntry, "");
    const onPop = (event: PopStateEvent) => {
      const entry = event.state as HistoryEntry | null;
      const close = guards.current.at(-1);
      if (close) {
        const { current: location, previous } = latest.current;
        history.pushState({ location, previous } satisfies HistoryEntry, "");
        close();
      } else if (entry) crossfade(() => commit(entry.location, entry.previous));
    };
    addEventListener("popstate", onPop);
    return () => removeEventListener("popstate", onPop);
  }, [commit]);

  const navigation = useMemo<Navigation>(() => {
    const go = (to: Location) => {
      const previous = latest.current.current;
      if (sameLocation(previous, to)) return;
      history.pushState({ location: to, previous } satisfies HistoryEntry, "");
      crossfade(() => commit(to, previous));
    };
    const replace = (to: Location) => {
      const { previous } = latest.current;
      history.replaceState({ location: to, previous } satisfies HistoryEntry, "");
      commit(to, previous);
    };
    return {
      state,
      go,
      replace,
      show: (tab) => go(tabTarget(latest.current, tab)),
      open: (query, sequence) => go({ tab: "ask", query, sequence }),
      up: () => {
        const { current, previous } = latest.current;
        const detour = isRoot(current) || current.date !== undefined;
        if (previous && (previous.tab === current.tab || detour)) history.back();
        else crossfade(() => replace(isRoot(current) ? HOME : parentOf(current)));
      },
      forget: () => {
        const { current } = latest.current;
        latest.current = move(INITIAL, current);
        setState(latest.current);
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
