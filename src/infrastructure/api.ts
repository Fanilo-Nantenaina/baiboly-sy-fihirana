import { invoke } from "@tauri-apps/api/core";
import type {
  Answer,
  Book,
  CalendarDate,
  Hymn,
  Hymnal,
  HymnSummary,
  Passage,
  SeriesSetting,
  Service,
  SundayReadings,
} from "../domain/types";

export const api = {
  ask: (input: string) => invoke<Answer>("ask", { input }),
  books: () => invoke<Book[]>("books"),
  chapter: (book: string, chapter: number) => invoke<Passage | null>("chapter", { book, chapter }),
  hymnals: () => invoke<Hymnal[]>("hymnals"),
  hymnIndex: (hymnal: string) => invoke<HymnSummary[]>("hymn_index", { hymnal }),
  hymn: (hymnal: string, number: number) => invoke<Hymn | null>("hymn", { hymnal, number }),
  sunday: (from: CalendarDate, setting: SeriesSetting) =>
    invoke<SundayReadings>("sunday", { from, setting }),
  liturgy: () => invoke<Service[]>("liturgy"),
};
