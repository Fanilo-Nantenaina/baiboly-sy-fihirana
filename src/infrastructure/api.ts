import { invoke as call } from "#platform/invoke";
import { failureAsking } from "../domain/failure";
import type {
  AnnotatedVerse,
  BackupInfo,
  Book,
  CalendarDate,
  Celebration,
  Collection,
  DayOutline,
  DayReadings,
  Devotion,
  Direction,
  Entry,
  Freshness,
  HitGroup,
  Hymnal,
  HymnSummary,
  HymnTheme,
  LectionaryYear,
  MarkColor,
  PlanPreview,
  PlanProgress,
  PlanSpec,
  PrayerGroup,
  Profile,
  Quote,
  Related,
  Reply,
  Scope,
  SearchResults,
  SeriesSetting,
  Service,
  Shelf,
  Suggestion,
  Sunday,
  VerseId,
} from "../domain/types";

const invoke = <T>(command: string, args?: Record<string, unknown>): Promise<T> =>
  call<T>(command, args).catch((error: unknown) =>
    Promise.reject(failureAsking(error, command, args)),
  );

/** Les livres et les chants ne changent pas tant que l’app est ouverte : on ne les demande qu’une fois. */
function once<T>(load: (name: string) => Promise<T>): (name?: string) => Promise<T> {
  const known = new Map<string, Promise<T>>();
  return (name = "") => {
    const asked = known.get(name) ?? load(name);
    known.set(name, asked);
    asked.catch(() => known.delete(name));
    return asked;
  };
}

export const api = {
  profiles: () => invoke<Profile[]>("profiles"),
  chooseProfile: (id: string) => invoke<Profile>("choose_profile", { id }),
  readingsFreshness: (today: CalendarDate) =>
    invoke<Freshness | null>("readings_freshness", { today }),
  updateReadings: (today: CalendarDate) => invoke<Freshness | null>("update_readings", { today }),
  latestDevotion: (today: CalendarDate) => invoke<Devotion>("latest_devotion", { today }),
  ask: (input: string, scope: Scope = "all") => invoke<Reply>("ask", { input, scope }),
  moreHits: (input: string, kind: keyof SearchResults, from: number, to: number) =>
    invoke<HitGroup>("more_hits", { input, kind, from, to }),
  related: (input: string) => invoke<Related[]>("related", { input }),
  celebrations: (input: string, from: CalendarDate, setting: SeriesSetting | null) =>
    invoke<Celebration[]>("celebrations", { input, from, setting }),
  suggestions: (date: CalendarDate, hour: number) =>
    invoke<Suggestion[]>("suggestions", { date, hour }),
  quoteVerses: (selection: VerseId[]) => invoke<Quote>("quote_verses", { selection }),
  quoteHymn: (hymnal: string, number: number) => invoke<string>("quote_hymn", { hymnal, number }),
  hymnThemes: (from: CalendarDate, setting: SeriesSetting | null) =>
    invoke<HymnTheme[]>("hymn_themes", { from, setting }),
  lectionaryYears: (today: CalendarDate, setting: SeriesSetting | null) =>
    invoke<LectionaryYear[]>("lectionary_years", { today, setting }),
  lectionaryYear: (year: number, setting: SeriesSetting | null) =>
    invoke<DayReadings[]>("lectionary_year", { year, setting }),
  prayers: (church: string) => invoke<PrayerGroup[]>("prayers", { church }),
  quotePrayer: (church: string, id: string) => invoke<string>("quote_prayer", { church, id }),
  books: once(() => invoke<Book[]>("books")),
  hymnals: once(() => invoke<Hymnal[]>("hymnals")),
  hymnIndex: once((hymnal) => invoke<HymnSummary[]>("hymn_index", { hymnal })),
  sunday: (from: CalendarDate, direction: Direction, setting: SeriesSetting | null) =>
    invoke<Sunday>("sunday", { from, direction, setting }),
  month: (year: number, month: number, setting: SeriesSetting | null) =>
    invoke<DayOutline[]>("month", { year, month, setting }),
  dailyVerse: (date: CalendarDate) => invoke<Quote | null>("daily_verse", { date }),
  liturgy: () => invoke<Service[]>("liturgy"),
  rite: (id: string) => invoke<Service[]>("rite", { id }),
  shelf: () => invoke<Shelf>("shelf"),
  setFavorite: (entry: Entry, favorite: boolean) =>
    invoke<void>("set_favorite", { entry, favorite }),
  record: (entry: Entry) => invoke<void>("record", { entry }),
  clearHistory: () => invoke<void>("clear_history"),
  createCollection: (name: string, entries: Entry[]) =>
    invoke<number>("create_collection", { name, entries }),
  saveCollection: (collection: Collection) => invoke<void>("save_collection", { collection }),
  deleteCollection: (id: number) => invoke<void>("delete_collection", { id }),
  plan: (today: CalendarDate) => invoke<PlanProgress | null>("plan", { today }),
  previewPlan: (spec: PlanSpec, today: CalendarDate) =>
    invoke<PlanPreview>("preview_plan", { spec, today }),
  startPlan: (spec: PlanSpec, today: CalendarDate) => invoke<void>("start_plan", { spec, today }),
  markPlanStep: (step: number, done: CalendarDate | null) =>
    invoke<void>("mark_plan_step", { step, done }),
  stopPlan: () => invoke<void>("stop_plan"),
  annotations: () => invoke<AnnotatedVerse[]>("annotations"),
  setColor: (selection: VerseId[], color: MarkColor | null) =>
    invoke<void>("set_color", { selection, color }),
  setNote: (verse: VerseId, note: string) => invoke<void>("set_note", { verse, note }),
  saveBackup: (info: BackupInfo) => invoke<boolean>("save_backup", { info }),
  chooseBackup: () => invoke<BackupInfo | null>("choose_backup"),
  restoreBackup: () => invoke<BackupInfo>("restore_backup"),
  /** Ce qui a arrêté le moteur la dernière fois ; dit une seule fois. */
  lastCrash: () => invoke<string | null>("last_crash"),
  /** Les données illisibles ont été mises de côté ; dit une seule fois. */
  belongingsLost: () => invoke<boolean | null>("belongings_lost"),
  publishAgenda: (from: CalendarDate, setting: SeriesSetting | null) =>
    invoke<void>("publish_agenda", { from, setting }),
};
