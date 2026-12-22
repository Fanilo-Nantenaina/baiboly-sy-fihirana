import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { flushSync } from "react-dom";
import { reveal, type Origin } from "../appearance/reveal";
import { applyToDocument, followSystem, looksDifferent } from "./document";
import { merge, type Settings, type SettingsPatch } from "./model";
import { loadSettings, writeSettings } from "./storage";

interface SettingsStore {
  settings: Settings;
  update: (patch: SettingsPatch, origin?: Origin) => void;
}

const SettingsContext = createContext<SettingsStore | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(() => {
    const initial = loadSettings();
    applyToDocument(initial);
    return initial;
  });
  const current = useRef(settings);

  const commit = useCallback((next: Settings) => {
    flushSync(() => setSettings(next));
    current.current = next;
    applyToDocument(next);
    writeSettings(JSON.stringify(next));
  }, []);

  const update = useCallback(
    (patch: SettingsPatch, origin?: Origin) => {
      const previous = current.current;
      const next = merge(previous, patch);
      if (looksDifferent(previous, next)) reveal(() => commit(next), origin);
      else commit(next);
    },
    [commit],
  );

  useEffect(
    () =>
      followSystem(() => {
        const settings = current.current;
        if (settings.appearance.mode === "system") reveal(() => commit({ ...settings }));
      }),
    [commit],
  );

  return (
    <SettingsContext.Provider value={{ settings, update }}>{children}</SettingsContext.Provider>
  );
}

export function useSettings(): SettingsStore {
  const store = useContext(SettingsContext);
  if (!store) throw new Error("SettingsProvider missing");
  return store;
}
