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

/** La fin d’un vers telle que le chœur l’orne : elle peut compter plus de temps que l’écrit, et le vers suivant l’attend. */
export interface Ending {
  /** Le premier temps de la mesure qu’elle remplace, jusqu’à la barre. */
  from: number;
  lines: Partial<Record<Voice, string[]>>;
  /** La force de ce qu’elle ajoute, en part de celle du chant ; pleine si rien ne le dit. */
  force?: number;
  /** Le silence où le chœur respire avant le vers suivant, en millisecondes. */
  breath?: number;
  /** Le temps écrit où elle mène : ailleurs, le vers se tient comme il est écrit. */
  before?: number;
}

export interface Bar {
  /** Ce qui précède chaque temps : « : », « | » au temps fort du milieu, une espace au début. */
  beats: string;
  /** Pour chaque ligne de la portée, ce que porte chaque temps. */
  lines: string[][];
  /** Double barre à la fin. */
  double?: boolean;
  /** La mesure se finit dans le groupe suivant. */
  open?: boolean;
  /** Ses derniers temps que la fiche laisse vides : la levée d’une reprise se chante à leur place. */
  rest?: number;
  marks?: string[];
  /** Ce qui se lit à la fin : un renvoi, « Farany ». */
  ends?: string[];
  signs?: (Sign | Hairpin)[];
  /** Les notes qui portent plusieurs mots, et combien de temps elles durent. */
  recited?: [beat: number, length: number][];
  /** Les nouvelles tonalités, chacune à partir de son temps ; `octaves` quand leur « do » n’est pas le plus proche. */
  keys?: [beat: number, key: string, octaves?: number][];
  ending?: Ending;
}

export interface Group {
  rows: string;
  bars: Bar[];
  /** La strophe de chaque ligne de paroles, quand les strophes se suivent sur leurs propres notes. */
  verses?: number[];
  /** Le refrain commence-t-il ici ? Dit quand la strophe finit déjà sur des vers communs à toutes. */
  refrain?: boolean;
  /** Le geste à faire avant de chanter ce groupe. */
  cue?: string;
  /** Une autre partie du même air commence ici, avec sa mesure et son allure. */
  time?: string;
  mood?: string;
}

/** Ce qui se joue autour des strophes, comme à l’église. */
export interface Frame {
  /** La reprise : la mélodie qui revient le plus. Elle annonce le chant. */
  again?: Trail;
  /** Les dernières phrases de l’air, qui relient les deux dernières strophes. */
  transition?: Trail;
  /** La transition prise un vers ou deux plus tôt, pour l’air qui la ferait passer trop vite. */
  fuller?: Trail;
  /** Ce qui referme le chant en s’éteignant : sa dernière phrase, jamais tout son refrain. */
  closing?: Trail;
  /** Les temps de l’« Amena » final, qui ne se dit qu’une fois tout chanté. */
  amen?: number;
  /** Les temps où une phrase commence dans la transition : un passage trop long s’y prend plus tard. */
  starts?: number[];
}

export interface Tune {
  key: string;
  time: string;
  mood: string;
  /** Temps par minute relevés sur un enregistrement ; ils l’emportent sur les mots de l’auteur. */
  pace?: number;
  /** L’air que les assemblées chantent, et non celui d’une fiche. */
  heard?: boolean;
  /** Auteurs des paroles et de la musique. */
  credits?: string[];
  groups: Group[];
  /** La strophe écrite dans les groupes ; la première quand rien ne le dit. */
  lead?: number;
  /** Pour chaque autre strophe : les paroles, par mesure, par ligne de paroles, par temps ; rien au refrain. */
  verses: Partial<Record<string, string[][][]>>;
  /** L’ordre de lecture quand la fiche renvoie en arrière : par strophe, « last » pour la dernière, « * » sinon. */
  routes?: Partial<Record<string, Trail>>;
  /** Absent, les strophes se suivent sans rien autour. */
  frame?: Frame;
}

/** Ce que la fiche d’un chant apporte. */
export interface Score {
  tunes: Tune[];
  /** Pour une ligne de paroles, la place des voyelles qui s’écrivent sans se chanter. */
  silent: Partial<Record<string, number[]>>;
}

export const isVoice = (row: unknown): row is Voice => VOICES.some((voice) => voice === row);

export const rowsOf = (group: Group) => [...group.rows] as Row[];

/** Les voix que l’air fait entendre, de haut en bas. */
export const voicesOf = ({ groups }: Tune) =>
  VOICES.filter((voice) => groups.some(({ rows }) => rows.includes(voice)));

/** L’air qui s’ouvre : celui que les assemblées chantent, sinon le premier. */
export const openingOf = (tunes: Tune[]) =>
  Math.max(
    0,
    tunes.findIndex(({ heard }) => heard),
  );

/** Un seul chante tout l’air, comme un pasteur devant l’assemblée. */
export const isSolo = (tune: Tune) => voicesOf(tune).length === 1;
