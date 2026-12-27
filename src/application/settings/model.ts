import type { ReminderHours, SeriesSetting } from "../../domain/types";
import type { Tab } from "../navigation/model";
import { HOME_BLOCKS, type HomeSettings } from "./home";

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
  version: 3;
  /** Église dont l’app suit les recueils et les lectures. */
  profile: string;
  appearance: AppearanceSettings;
  text: TextSettings;
  reading: ReadingSettings;
  /** Onglet montré à l’ouverture ; `last`, celui où l’on était. */
  start: Tab | "last";
  home: HomeSettings;
  reminders: ReminderHours;
  reducedMotion: boolean;
  series: SeriesSetting | null;
}

export const DEFAULT_SETTINGS: Settings = {
  version: 3,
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
  start: "ask",
  home: { order: [...HOME_BLOCKS], hidden: [] },
  reminders: { eve: null, verse: null },
  reducedMotion: false,
  series: null,
};

export const UNKNOWN_SERIES: SeriesSetting = { liturgical_year: 0, series: 1 };

export const TEXT_LIMITS = {
  scale: { min: 0.8, max: 2.2, step: 0.05 },
  lineHeight: { min: 1.3, max: 2.2, step: 0.05 },
};

type Section = "appearance" | "text" | "reading" | "home" | "reminders";

export type SettingsPatch = Partial<
  Pick<Settings, "profile" | "start" | "reducedMotion" | "series">
> & {
  [K in Section]?: Partial<Settings[K]>;
};

export function merge(current: Settings, patch: SettingsPatch): Settings {
  return {
    ...current,
    ...patch,
    appearance: { ...current.appearance, ...patch.appearance },
    text: { ...current.text, ...patch.text },
    reading: { ...current.reading, ...patch.reading },
    home: { ...current.home, ...patch.home },
    reminders: { ...current.reminders, ...patch.reminders },
  };
}

/** Un téléphone se tient près des yeux : son texte commence au plus petit. */
export const defaultsFor = (phone: boolean): Settings =>
  phone ? merge(DEFAULT_SETTINGS, { text: { scale: TEXT_LIMITS.scale.min } }) : DEFAULT_SETTINGS;

type Stored = SettingsPatch & { version: number };

/** Jusqu’à la version 2, la taille d’origine s’enregistrait comme si elle avait été choisie. */
function chosenIn({ version, ...patch }: Stored): SettingsPatch {
  if (version > 2 || patch.text?.scale !== DEFAULT_SETTINGS.text.scale) return patch;
  const { scale: _, ...text } = patch.text;
  return { ...patch, text };
}

interface LegacySettings {
  fontScale?: number;
  theme?: ColorMode;
  series?: SeriesSetting | null;
}

export function restore(raw: unknown, defaults = DEFAULT_SETTINGS): Settings {
  if (!raw || typeof raw !== "object") return defaults;
  if ((raw as Stored).version >= 2) return merge(defaults, chosenIn(raw as Stored));
  const legacy = raw as LegacySettings;
  return merge(defaults, {
    appearance: legacy.theme ? { mode: legacy.theme } : undefined,
    text: legacy.fontScale ? { scale: legacy.fontScale } : undefined,
    series: legacy.series ?? null,
  });
}
