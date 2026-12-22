import type { SeriesSetting } from "../../domain/types";

export type ColorMode = "system" | "light" | "dark";
export type PaletteId = "lova" | "ala" | "ranomasina" | "volamena" | "volomparasy" | "vato";
export type FontFamily = "serif" | "sans" | "readable";
export type TextAlign = "start" | "justify";

export interface AppearanceSettings {
  mode: ColorMode;
  palette: PaletteId;
  highContrast: boolean;
  trueBlack: boolean;
}

export interface TextSettings {
  scale: number;
  family: FontFamily;
  lineHeight: number;
  align: TextAlign;
}

export interface ReadingSettings {
  verseNumbers: boolean;
  bookLayout: boolean;
  refrainEveryStanza: boolean;
  notes: boolean;
  keepAwake: boolean;
}

export interface Settings {
  version: 2;
  /** Église dont l’app suit les recueils et les lectures. */
  profile: string;
  appearance: AppearanceSettings;
  text: TextSettings;
  reading: ReadingSettings;
  reducedMotion: boolean;
  series: SeriesSetting | null;
}

export const DEFAULT_SETTINGS: Settings = {
  version: 2,
  profile: "flm",
  appearance: { mode: "system", palette: "lova", highContrast: false, trueBlack: false },
  text: { scale: 1, family: "serif", lineHeight: 1.6, align: "start" },
  reading: {
    verseNumbers: true,
    bookLayout: true,
    refrainEveryStanza: true,
    notes: true,
    keepAwake: true,
  },
  reducedMotion: false,
  series: null,
};

export const UNKNOWN_SERIES: SeriesSetting = { liturgical_year: 0, series: 1 };

export const TEXT_LIMITS = {
  scale: { min: 0.8, max: 2.2, step: 0.05 },
  lineHeight: { min: 1.3, max: 2.2, step: 0.05 },
};

type Section = "appearance" | "text" | "reading";

export type SettingsPatch = Partial<Pick<Settings, "profile" | "reducedMotion" | "series">> & {
  [K in Section]?: Partial<Settings[K]>;
};

export function merge(current: Settings, patch: SettingsPatch): Settings {
  return {
    ...current,
    ...patch,
    appearance: { ...current.appearance, ...patch.appearance },
    text: { ...current.text, ...patch.text },
    reading: { ...current.reading, ...patch.reading },
  };
}

interface LegacySettings {
  fontScale?: number;
  theme?: ColorMode;
  series?: SeriesSetting | null;
}

export function restore(raw: unknown): Settings {
  if (!raw || typeof raw !== "object") return DEFAULT_SETTINGS;
  if ((raw as Settings).version === 2) return merge(DEFAULT_SETTINGS, raw as SettingsPatch);
  const legacy = raw as LegacySettings;
  return merge(DEFAULT_SETTINGS, {
    appearance: legacy.theme ? { mode: legacy.theme } : undefined,
    text: legacy.fontScale ? { scale: legacy.fontScale } : undefined,
    series: legacy.series ?? null,
  });
}
