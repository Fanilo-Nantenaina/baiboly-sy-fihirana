import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { Freshness, Profile } from "../../domain/types";
import { api } from "../../infrastructure/api";
import { useSettings } from "../settings/store";
import { useToday } from "../useNow";

interface ChurchStore {
  profile: Profile;
  profiles: Profile[];
  /** Absent : les lectures de cette Église ne dépendent d’aucune publication. */
  freshness: Freshness | null;
  /** Change dès que de nouvelles lectures arrivent. */
  revision: number;
  updateReadings: () => Promise<Freshness | null>;
}

const ChurchContext = createContext<ChurchStore | null>(null);

export function ChurchProvider({ children }: { children: ReactNode }) {
  const chosen = useSettings().settings.profile;
  const day = useToday();
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [profile, setProfile] = useState<Profile>();
  const [freshness, setFreshness] = useState<Freshness | null>(null);
  const [revision, setRevision] = useState(0);

  const updateReadings = useCallback(async () => {
    const next = await api.updateReadings(day);
    setFreshness(next);
    setRevision((count) => count + 1);
    return next;
  }, [day]);

  useEffect(() => {
    api.profiles().then(setProfiles, console.error);
  }, []);

  useEffect(() => {
    let active = true;
    const follow = async () => {
      const next = await api.chooseProfile(chosen);
      const known = await api.readingsFreshness(day);
      if (!active) return;
      setProfile(next);
      setFreshness(known);
      if (known?.due) await updateReadings();
    };
    follow().catch(console.error);
    return () => {
      active = false;
    };
  }, [chosen, day, updateReadings]);

  const store = useMemo(
    () => profile && { profile, profiles, freshness, revision, updateReadings },
    [profile, profiles, freshness, revision, updateReadings],
  );
  return store && <ChurchContext.Provider value={store}>{children}</ChurchContext.Provider>;
}

export function useChurch(): ChurchStore {
  const store = useContext(ChurchContext);
  if (!store) throw new Error("ChurchProvider missing");
  return store;
}
