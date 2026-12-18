import { useCallback, useEffect, useState } from "react";
import type { SeriesSetting } from "../domain/types";

export type Theme = "system" | "light" | "dark";

export interface Settings {
  fontScale: number;
  theme: Theme;
  series: SeriesSetting | null;
}

const STORAGE_KEY = "baiboly.settings";
const DEFAULTS: Settings = { fontScale: 1, theme: "system", series: null };

function read(): Settings {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}") };
  } catch {
    return DEFAULTS;
  }
}

export function useSettings() {
  const [settings, setSettings] = useState<Settings>(read);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    const root = document.documentElement;
    root.style.setProperty("--font-scale", String(settings.fontScale));
    root.dataset.theme = settings.theme;
  }, [settings]);
  const update = useCallback(
    (patch: Partial<Settings>) => setSettings((current) => ({ ...current, ...patch })),
    [],
  );
  return { settings, update };
}
