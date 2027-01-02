export type * from "./ceremony";
import type { ReadPrayer } from "./ceremony";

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

export interface LineBreak {
  at: number;
  kind: "paragraph" | "line" | "stanza";
}

export interface PassageLink {
  note?: number;
  at: number;
  len: number;
  query: string;
}

export interface Verse {
  chapter: number;
  n: number;
  text: string;
  heading?: string;
  notes?: string[];
  breaks?: LineBreak[];
  links?: PassageLink[];
}

export interface Passage {
  book: string;
  book_name: string;
  label: string;
  chapter: number;
  verses: Verse[];
}

export interface Stanza {
  /** 0 : strophe sans numéro. */
  n: number;
  heading?: string;
  lines: string[];
  refrain_after: boolean;
}

export interface HymnSection {
  part: string;
  title: string | null;
}

export interface Hymn {
  hymnal: string;
  hymnal_name: string;
  number: number;
  /** « 123 », ou « 123b » pour le second chant d’une page. */
  mark: string;
  section: HymnSection | null;
  title: string | null;
  subtitle: string | null;
  note: string | null;
  first_line: string;
  stanzas: Stanza[];
  refrain: string[] | null;
  /** Le refrain est chanté avant la première strophe. */
  refrain_first: boolean;
}

export interface HymnSummary {
  number: number;
  mark: string;
  first_line: string;
  /** À défaut d’auteur, ce que le livre en dit : « Hira anglikana ». */
  author: string | null;
  section: HymnSection | null;
}

export interface Hit {
  target: string;
  label: string;
  snippet: string;
  /** Chant où les mots sont dans le titre ou le premier vers : il passe avant les autres. */
  opening?: boolean;
}

export interface HitGroup {
  total: number;
  hits: Hit[];
}

export interface SearchResults {
  hymns: HitGroup;
  prayers: HitGroup;
  verses: HitGroup;
}

export interface Board {
  entries: Entry[];
  missing: string[];
}

/** Contenu dans lequel une saisie est comprise. */
export type Scope = "all" | "bible" | "hymns";

export type Answer =
  | { type: "nothing" }
  | { type: "hymn"; value: Hymn }
  | { type: "passages"; value: Passage[] }
  | { type: "prayer"; value: ReadPrayer }
  | { type: "board"; value: Board }
  | { type: "search"; value: SearchResults };

export interface Entry {
  query: string;
  label: string;
  detail?: string;
}

export interface Reply {
  answer: Answer;
  entry: Entry | null;
  previous: Entry | null;
  next: Entry | null;
}

export interface VerseId {
  book: string;
  chapter: number;
  n: number;
}

export type MarkColor = "yellow" | "green" | "blue" | "pink" | "violet";

export interface Annotation extends VerseId {
  color?: MarkColor;
  note?: string;
  updated: number;
}

export interface AnnotatedVerse extends Annotation {
  book_name: string;
  label: string;
  text: string;
}

export interface Quote {
  entry: Entry;
  /** Prêt à copier, avec sa référence. */
  text: string;
  /** Les versets seuls, ligne par ligne. */
  lines: string[];
}

/** Heure de chaque rappel ; `null`, il n’a pas lieu. */
export interface ReminderHours {
  /** Veille d’un dimanche ou d’une fête. */
  eve: number | null;
  verse: number | null;
}

export interface Collection {
  id: number;
  name: string;
  entries: Entry[];
}

export interface Shelf {
  favorites: Entry[];
  history: Entry[];
  collections: Collection[];
}

export interface BackupInfo {
  created: string;
  settings: string;
  choices?: string;
}

export type Cycle = "series" | "dated" | "roman";

export interface Profile {
  id: string;
  name: string;
  short: string;
  hymnals: string[];
  lectionary: { cycle: Cycle; title: string; series?: SeriesSetting };
  /** Absent : l’app n’a pas la liturgie de cette Église. */
  liturgy?: { pastor: string; assembly: string; all: string; leader: string };
  /** Cérémonies célébrées à part des cultes. */
  rites?: Rite[];
  /** Elle publie une méditation chaque jour. */
  devotion?: boolean;
  /** Elle dit « Jesoa » ; les autres disent « Jesosy ». */
  jesoa?: boolean;
}

/** Méditation du jour : ce qu’elle fait lire et chanter, et la page où la lire. */
export interface Devotion {
  date: CalendarDate;
  title: string;
  page: string;
  links: Entry[];
}

export interface Rite {
  id: string;
  title: string;
  /** Le titre sous lequel le livre la range. */
  group: string;
}

/** État d’un perikopa publié au fil du temps. */
export interface Freshness {
  until: CalendarDate | null;
  checked: CalendarDate | null;
  due: boolean;
}

export interface CalendarDate {
  year: number;
  month: number;
  day: number;
}

export type Direction = "forward" | "backward";

export interface Reading {
  reference: string;
  label?: string;
  hymns: number[];
  hymn_ranges?: [number, number][];
}

export interface NamedReading extends Reading {
  kind: string;
  /** Livre que cette Baiboly ne contient pas. */
  absent?: boolean;
  /** Au choix avec celle qui la précède. */
  joined?: boolean;
}

export interface Celebration {
  date: CalendarDate;
  name: string;
  liturgical_year: number;
}

export type Kinship = "parallels" | "hymns" | "sung" | "readings" | "kindred";

export interface Related {
  kind: Kinship;
  entries: Entry[];
}

export interface Suggestion {
  title: string;
  entries: Entry[];
}

/** Couleur du jour, à l’autel et sur le pasteur. */
export type DayColour = "white" | "green" | "red" | "violet" | "black";

export interface DayReadings {
  celebration: Celebration;
  theme: string | null;
  colour?: DayColour;
  /** Prière que le livre donne pour ce jour. */
  prayer?: string;
  cycle: CycleYear | null;
  series: number;
  /** Sans série choisie, seulement les lectures qui n’en dépendent pas. */
  readings: NamedReading[];
  /** Une ligne par texte lu ; plusieurs références quand l’une d’elles est à choisir. */
  references: string[][];
  notes: string[];
  /** Vide si l’Église n’a pas de séries. */
  groups: number[][];
}

export interface Sunday extends DayReadings {
  /** Chants proposés à chaque lecture ; vide si l’Église en donne. */
  proposed: Entry[][];
}

export interface DayOutline {
  celebration: Celebration;
  readings: string[][];
}

/** Chants du jour, du temps de l’année ou d’un thème du recueil. */
export interface HymnTheme {
  id: string;
  title: string;
  entries: Entry[];
}

/** Place d’une année dans son cycle : troisième série, année A. */
export type CycleYear = { series: number } | { letter: string };

export interface LectionaryYear {
  liturgical_year: number;
  /** Absent sans cycle. */
  cycle: CycleYear | null;
}

export interface SeriesSetting {
  liturgical_year: number;
  series: number;
}

export interface Hymnal {
  id: string;
  name: string;
  abbrev: string;
  /** Les chants y sont repérés par leur page. */
  paged: boolean;
}

export type PlanScope =
  { type: "bible" } | { type: "testament"; value: "OT" | "NT" } | { type: "book"; value: string };

export type PlanPace =
  { type: "days"; value: number } | { type: "chapters_per_day"; value: number };

export interface PlanSpec {
  scope: PlanScope;
  pace: PlanPace;
}

export interface PlanPreview {
  title: string;
  steps: number;
  verses_per_step: number;
  finishes: CalendarDate | null;
}

export interface PlanStep {
  query: string;
  verses: number;
  done: boolean;
}

export interface PlanProgress {
  title: string;
  steps: PlanStep[];
  done: number;
  current: number | null;
  read_today: boolean;
  finishes: CalendarDate | null;
}
