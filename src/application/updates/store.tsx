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
import type { Release } from "../../domain/release";
import { HAS_UPDATES, updates } from "../../infrastructure/updates";
import { useToast } from "../toast";
import { useToday } from "../useNow";

type Activity = "idle" | "checking" | "downloading";

interface UpdatesStore {
  release: Release | null;
  activity: Activity;
  check: () => void;
  download: () => void;
  stop: () => void;
  install: () => void;
}

const UpdatesContext = createContext<UpdatesStore | null>(null);

export function UpdatesProvider({ children }: { children: ReactNode }) {
  const notify = useToast();
  const day = useToday();
  const [release, setRelease] = useState<Release | null>(null);
  const [activity, setActivity] = useState<Activity>("idle");
  const busy = useRef(false);

  /** Une seule tâche à la fois. */
  const during = useCallback(async (next: Activity, task: () => Promise<void>) => {
    if (busy.current) return;
    busy.current = true;
    setActivity(next);
    try {
      await task();
    } finally {
      busy.current = false;
      setActivity("idle");
    }
  }, []);

  /** À l’ouverture, puis chaque jour au retour à l’écran ; sans réseau, rien ne se dit. */
  useEffect(() => {
    if (!HAS_UPDATES) return;
    during("checking", async () => setRelease(await updates.check())).catch(() => {});
  }, [day, during]);

  const install = useCallback(() => {
    updates.install().catch(() => notify("Tsy nisokatra ny fametrahana."));
  }, [notify]);

  const check = useCallback(() => {
    during("checking", async () => {
      const found = await updates.check();
      setRelease(found);
      if (!found) notify("Efa ny kinova farany no ampiasainao.");
    }).catch(() => notify("Tsy azo ny GitHub. Jereo ny aterineto."));
  }, [during, notify]);

  const download = useCallback(() => {
    const follow = (received: number) => setRelease((known) => known && { ...known, received });
    during("downloading", async () => {
      if (!(await updates.download(follow))) return;
      setRelease((known) => known && { ...known, received: known.size, ready: true });
      install();
    }).catch(() => notify("Tapaka ny fakana. Tohizo rehefa misy aterineto."));
  }, [during, install, notify]);

  const stop = useCallback(() => void updates.stop(), []);

  const store = useMemo(
    () => ({ release, activity, check, download, stop, install }),
    [release, activity, check, download, stop, install],
  );
  return <UpdatesContext.Provider value={store}>{children}</UpdatesContext.Provider>;
}

export function useUpdates(): UpdatesStore {
  const store = useContext(UpdatesContext);
  if (!store) throw new Error("UpdatesProvider missing");
  return store;
}
