export interface Book {
  id: string;
  order: number;
  testament: string;
  name: string;
  title: string;
  abbrev: string;
  aliases: string[];
  chapters: number;
}

export interface Verse {
  chapter: number;
  n: number;
  text: string;
  heading?: string;
  notes?: string[];
}

export interface Passage {
  book: string;
  book_name: string;
  label: string;
  chapter: number;
  verses: Verse[];
}

export interface Stanza {
  n: number;
  lines: string[];
  refrain_after: boolean;
}

export interface Hymn {
  hymnal: string;
  hymnal_name: string;
  number: number;
  title: string | null;
  note: string | null;
  first_line: string;
  stanzas: Stanza[];
  refrain: string[] | null;
}

export interface HymnSummary {
  number: number;
  first_line: string;
}

export interface Hit {
  kind: "verse" | "hymn";
  target: string;
  label: string;
  snippet: string;
}

export type Answer =
  | { type: "nothing" }
  | { type: "hymn"; value: Hymn }
  | { type: "passages"; value: Passage[] }
  | { type: "search"; value: Hit[] };

export interface CalendarDate {
  year: number;
  month: number;
  day: number;
}

export interface Reading {
  reference: string;
  label?: string;
  hymns: number[];
  hymn_ranges?: [number, number][];
}

export interface SundayReadings {
  celebration: { date: CalendarDate; name: string; liturgical_year: number };
  series: number;
  old_testament: string | null;
  epistle: Reading | null;
  gospels: Reading[];
  notes: string[];
}

export interface SeriesSetting {
  liturgical_year: number;
  series: number;
}

export type Voice = "rubric" | "pastor" | "assembly" | "all" | "leader" | "hymn";

export interface LiturgyStep {
  voice: Voice;
  sung: boolean;
  key?: string;
  lines: string[];
}

export interface LiturgySection {
  title: string;
  steps: LiturgyStep[];
}

export interface Service {
  title: string;
  sections: LiturgySection[];
}

export type Hymnal = [id: string, name: string];
