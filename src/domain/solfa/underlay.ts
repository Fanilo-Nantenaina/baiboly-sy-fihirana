import { isVoice, rowsOf, type Bar, type Group, type Tune, type Voice } from "./score";

/** Une voix, les paroles d’une strophe, ou celles du refrain. */
export type StaffRow =
  | Voice
  | { verse: number; alone?: true }
  /** `except` : les strophes qui y chantent leurs propres mots. */
  | { refrain: true; except?: number[] };

export interface StaffGroup {
  rows: StaffRow[];
  bars: Bar[];
  /** Le refrain commence ici. */
  opensRefrain: boolean;
  /** Le geste à faire avant. */
  cue?: string;
  /** La mesure et l’allure d’une nouvelle partie. */
  heading?: string;
}

interface Line {
  row: StaffRow;
  read: (bar: number) => string[];
}

const FIRST = 1;
/** Un « Amena » final se chante après toutes les strophes, sans être un refrain. */
const CLOSING = "amena";
/** Une levée ne fait pas une ouverture. */
const LEAST_OPENING = 2;

/** La fiche sait-elle poser cette strophe sous les notes ? */
export function isLaid({ groups, verses, lead = FIRST }: Tune, verse: number) {
  if (verse in verses) return true;
  const sung = groups.filter(({ rows }) => rows.includes("w"));
  return sung.some((group) => group.verses?.includes(verse) ?? verse === lead);
}

/** Les strophes que l’air porte, celle des groupes d’abord. */
export const versesOf = ({ verses, lead = FIRST }: Tune) => [
  lead,
  ...Object.keys(verses).map(Number),
];

/** Les strophes se suivent, chacune sur ses propres notes : l’air ne se chante qu’une fois. */
export const runsOn = (tune: Tune) => tune.groups.some(({ verses }) => verses);

/** Les strophes chantées à chaque tour : celles qui se suivent sur leurs notes n’en font qu’un. */
export function turnsOf(tune: Tune, verses: number[]): number[][] {
  if (!runsOn(tune)) return verses.map((verse) => [verse]);
  const written = [...new Set(tune.groups.flatMap((group) => group.verses ?? []))];
  const turns = [written];
  const taken = new Set<number>();
  for (const verse of verses.filter((it) => it in tune.verses)) {
    const host = hostOf(tune, verse);
    if (host === undefined) continue;
    if (turns.length === 1 || taken.has(host)) {
      turns.push(written);
      taken.clear();
    }
    taken.add(host);
    const last = turns.length - 1;
    turns[last] = turns[last].map((it) => (it === host ? verse : it));
  }
  return turns;
}

/** La strophe dont une autre prend les notes. */
function hostOf(tune: Tune, verse: number): number | undefined {
  let bar = 0;
  for (const { bars, verses } of tune.groups) {
    const rank =
      verses?.findIndex((_, line) => isWorded(tune, verse, bar, bars.length, line)) ?? -1;
    if (rank >= 0) return verses![rank];
    bar += bars.length;
  }
  return undefined;
}

/** Cette strophe a-t-elle des paroles sur cette ligne, dans ces mesures ? */
const isWorded = ({ verses }: Tune, verse: number, first: number, count: number, line: number) =>
  verses[verse]?.slice(first, first + count).some((bar) => bar[line]?.some(Boolean)) ?? false;

/** Une ligne de paroles se chante-t-elle quand ces strophes se chantent ? */
export const isSung = (row: Exclude<StaffRow, Voice>, turn: number[]) =>
  "verse" in row ? turn.includes(row.verse) : !row.except?.some((verse) => turn.includes(verse));

export const hasRefrain = (tune: Tune) => tune.groups.some(({ rows }) => rows.includes("r"));

const lettersOf = ({ rows, bars }: Group) =>
  bars
    .flatMap(({ lines }) => lines.filter((_, line) => !isVoice(rows[line])).flat())
    .join("")
    .replace(/\P{L}/gu, "")
    .toLowerCase();

/** Le chant dit-il déjà « Amen » à la fin ? */
export const endsOnAmen = ({ groups }: Tune) =>
  /amena?$/.test(lettersOf(groups[groups.length - 1]));

/** Une ouverture que seule la première strophe chante s’écrit à part, sans lignes vides pour les autres. */
export function parted(tune: Tune): Tune {
  const others = Object.keys(tune.verses).map(Number);
  let first = 0;
  const groups = tune.groups.flatMap((group): Group[] => {
    const start = first;
    first += group.bars.length;
    if (!others.length || group.verses || !group.rows.includes("w")) return [group];
    const lines = [...group.rows].filter((row) => row === "w").map((_, line) => line);
    const begun = group.bars.findIndex((_, bar) =>
      others.some((verse) => lines.some((line) => isWorded(tune, verse, start + bar, 1, line))),
    );
    if (begun < LEAST_OPENING) return [group];
    const { rows, bars } = group;
    return [
      { ...group, bars: bars.slice(0, begun) },
      { rows, bars: bars.slice(begun) },
    ];
  });
  return { ...tune, groups };
}

/** Les portées, avec toutes les strophes sous les mêmes notes ; le refrain ne s’écrit qu’une fois. */
export function staffOf(whole: Tune, verses: number[]): StaffGroup[] {
  const tune = parted(whole);
  const laid = verses.filter((verse) => isLaid(tune, verse));
  let first = 0;
  return tune.groups.map((group, index) => {
    const start = first;
    first += group.bars.length;
    let own = 0;
    const plan = rowsOf(group).flatMap((row, line): Line[] => {
      const written = (bar: number) => group.bars[bar].lines[line];
      if (isVoice(row)) return [{ row, read: written }];
      const rank = own++;
      const others = laid.filter((it) => isWorded(tune, it, start, group.bars.length, rank));
      const read = (verse: number) => (bar: number) =>
        tune.verses[verse]?.[start + bar][rank] ?? written(bar);
      const added = others.map((verse): Line => ({
        row: { verse, alone: true },
        read: read(verse),
      }));
      if (row === "r") {
        const except = others.length ? others : undefined;
        return [{ row: { refrain: true, except }, read: written }, ...added];
      }
      const only = group.verses?.[rank];
      if (only !== undefined)
        return [{ row: { verse: only, alone: true }, read: written }, ...added];
      return laid
        .filter((verse) => !(verse in tune.verses) || others.includes(verse))
        .map((verse) => ({ row: { verse }, read: read(verse) }));
    });
    return {
      rows: plan.map(({ row }) => row),
      bars: group.bars.map((bar, rank) => ({ ...bar, lines: plan.map(({ read }) => read(rank)) })),
      opensRefrain:
        group.refrain ??
        (group.rows.includes("r") &&
          !tune.groups[index - 1]?.rows.includes("r") &&
          lettersOf(group) !== CLOSING),
      cue: group.cue,
      heading: [group.time, group.mood].filter(Boolean).join(" · ") || undefined,
    };
  });
}
