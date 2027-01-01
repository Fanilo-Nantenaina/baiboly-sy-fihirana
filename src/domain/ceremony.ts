/** Ce qui se dit et se chante dans une cérémonie, et dans une prière. */
import type { Tune } from "./solfa/score";
import type { PassageLink } from "./types";

export type Voice = "rubric" | "pastor" | "assembly" | "all" | "leader" | "hymn" | "prayer";

/** Passage cité dans la ligne de rang `line`. */
export interface QuotedPassage extends PassageLink {
  line: number;
}

export interface LiturgyStep {
  voice: Voice;
  /** Celui qui répond, quand le livre le nomme. */
  speaker?: string;
  sung: boolean;
  key?: string;
  lines: string[];
  /** Rang des lignes qui décrivent un geste fait au milieu d’une parole. */
  gestures?: number[];
  links?: QuotedPassage[];
  /** La partition, quand le livre la donne. */
  tune?: Tune;
}

/** Prière, confession de foi ou engagement. */
export interface Prayer {
  id: string;
  title: string;
  /** « Apostolika », « Mat. 6:9-13 ». */
  subtitle?: string;
  steps: LiturgyStep[];
}

export interface PrayerGroup {
  title: string;
  prayers: Prayer[];
}

/** Prière ouverte, dans le livre de son Église. */
export interface ReadPrayer extends Prayer {
  church: string;
  group: string;
}

/** Chant que le livre propose, et les strophes à chanter s’il en nomme. */
export interface ProposedHymn {
  number: number;
  stanzas?: number[];
}

export type Occasion = "communion" | "no_communion";

/** Place d’un chant, de la prière du jour ou des lectures nommées, avant l’étape de rang `at`. */
export interface LiturgySlot {
  at: number;
  prayer?: boolean;
  readings?: string[];
  hymns?: ProposedHymn[];
  /** Thèmes où choisir un autre chant, le plus juste en premier. */
  themes?: string[];
}

export interface LiturgySection {
  title: string;
  /** Absent : la partie est dite à chaque culte. */
  occasion?: Occasion;
  steps: LiturgyStep[];
  slots?: LiturgySlot[];
}

export interface Service {
  title: string;
  sections: LiturgySection[];
}
