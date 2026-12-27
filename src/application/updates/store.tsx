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
import { isLater, type Release } from "../../domain/release";
import { APP_VERSION, HAS_UPDATES, updates } from "../../infrastructure/updates";
import { enter } from "../appearance/entrance";
import { report } from "../journal";
import { useToast } from "../toast";
import { useKept } from "../useKept";
import { useToday } from "../useNow";

export type Activity = "idle" | "checking" | "downloading" | "installing";

interface UpdatesStore {
  release: Release | null;
  activity: Activity;
  check: () => void;
  /** Téléchargement, installation puis réouverture de l’app, d’un seul geste. */
  update: () => void;
  stop: () => void;
}

const UpdatesContext = createContext<UpdatesStore | null>(null);

export function UpdatesProvider({ children }: { children: ReactNode }) {
  const notify = useToast();
  const day = useToday();
  const [release, setRelease] = useState<Release | null>(null);
  const [activity, setActivity] = useState<Activity>("idle");
  const [version, setVersion] = useKept("version", APP_VERSION);
  const busy = useRef(false);

  useEffect(() => {
    if (HAS_UPDATES) updates.confirm().catch(report);
    if (isLater(APP_VERSION, version)) {
      enter().then(() => notify(`Vita ny fanavaozana : kinova ${APP_VERSION}.`));
    }
    setVersion(APP_VERSION);
  }, []);

  const refuse = useCallback(
    (words: string) => (error: unknown) => {
      report(error);
      notify(words);
    },
    [notify],
  );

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
    during("checking", async () => setRelease(await updates.check())).catch(report);
  }, [day, during]);

  const check = useCallback(() => {
    during("checking", async () => {
      const found = await updates.check();
      setRelease(found);
      if (!found) notify("Efa ny kinova farany no ampiasainao.");
    }).catch(refuse("Tsy azo ny GitHub. Mila jerena ny aterineto."));
  }, [during, notify, refuse]);

  const ready = release?.ready ?? false;
  const update = useCallback(() => {
    const follow = (received: number) => setRelease((known) => known && { ...known, received });
    let failure = "Tapaka ny fakana. Tohizana rehefa misy aterineto.";
    during("downloading", async () => {
      if (!ready && !(await updates.download(follow))) return;
      setRelease((known) => known && { ...known, received: known.size, ready: true });
      failure = "Tsy tafapetraka ny kinova vaovao.";
      setActivity("installing");
      if (await updates.install()) await updates.restart();
    }).catch((error: unknown) => refuse(failure)(error));
  }, [ready, during, refuse]);

  const stop = useCallback(() => void updates.stop(), []);

  const store = useMemo(
    () => ({ release, activity, check, update, stop }),
    [release, activity, check, update, stop],
  );
  return <UpdatesContext.Provider value={store}>{children}</UpdatesContext.Provider>;
}

export function useUpdates(): UpdatesStore {
  const store = useContext(UpdatesContext);
  if (!store) throw new Error("UpdatesProvider missing");
  return store;
}
