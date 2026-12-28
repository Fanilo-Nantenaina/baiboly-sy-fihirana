/** Une voix, une ligne de paroles que chaque strophe change (« w »), ou celle du refrain (« r »). */
export type Row = Voice | "w" | "r";
/** « D » chante au-dessus de la mélodie ; une lettre revient quand une voix se partage. */
export type Voice = "D" | "S" | "A" | "T" | "B";

export const VOICES: Voice[] = ["D", "S", "A", "T", "B"];

type Segno = "segno" | `segno${string}`;
/** Un signe au-dessus d’un temps. */
export type Sign = [
  kind: "fermata" | "bis" | "breath" | "accent" | "marcato" | Segno,
  beat: number,
];
/** Un soufflet : du temps `from` au temps `to`, plus ou moins ouvert à chaque bout, de 0 à 1. */
export type Hairpin = ["<" | ">", from: number, to: number, begun: number, ended: number];

/** Des morceaux chantés à la suite, du premier temps compris au dernier exclu. */
export type Trail = [from: number, to: number][];

export interface Bar {
  /** Ce qui précède chaque temps : « : », « | » au temps fort du milieu, une espace au début. */
  beats: string;
  /** Pour chaque ligne de la portée, ce que porte chaque temps. */
  lines: string[][];
  /** Double barre à la fin. */
  double?: boolean;
  /** La mesure se finit dans le groupe suivant. */
  open?: boolean;
  marks?: string[];
  /** Ce qui se lit à la fin : un renvoi, « Farany ». */
  ends?: string[];
  signs?: (Sign | Hairpin)[];
  /** Les nouvelles tonalités, chacune à partir de son temps. */
  keys?: [beat: number, key: string][];
}

export interface Group {
  rows: string;
  bars: Bar[];
  /** La strophe de chaque ligne de paroles, quand les strophes se suivent sur leurs propres notes. */
  verses?: number[];
  /** Le geste à faire avant de chanter ce groupe. */
  cue?: string;
  /** Une autre partie du même air commence ici, avec sa mesure et son allure. */
  time?: string;
  mood?: string;
}

export interface Tune {
  key: string;
  time: string;
  mood: string;
  /** Auteurs des paroles et de la musique. */
  credits?: string[];
  groups: Group[];
  /** La strophe écrite dans les groupes ; la première quand rien ne le dit. */
  lead?: number;
  /** Pour chaque autre strophe : les paroles, par mesure, par ligne de paroles, par temps ; rien au refrain. */
  verses: Partial<Record<string, string[][][]>>;
  /** L’ordre de lecture quand la fiche renvoie en arrière : par strophe, « last » pour la dernière, « * » sinon. */
  routes?: Partial<Record<string, Trail>>;
}

export const isVoice = (row: unknown): row is Voice => VOICES.some((voice) => voice === row);

export const rowsOf = (group: Group) => [...group.rows] as Row[];

/** Les voix que l’air fait entendre, de haut en bas. */
export const voicesOf = ({ groups }: Tune) =>
  VOICES.filter((voice) => groups.some(({ rows }) => rows.includes(voice)));

/** Un seul chante tout l’air, comme un pasteur devant l’assemblée. */
export const isSolo = (tune: Tune) => voicesOf(tune).length === 1;
