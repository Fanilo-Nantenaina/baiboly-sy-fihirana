import { isVoice, rowsOf, type Bar, type Group, type Tune, type Voice } from "./score";

/** Une voix, les paroles d’une strophe, ou celles du refrain. */
export type StaffRow = Voice | { verse: number; alone?: true } | { refrain: true };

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

export const hasRefrain = (tune: Tune) => tune.groups.some(({ rows }) => rows.includes("r"));

const lettersOf = ({ rows, bars }: Group) =>
  bars
    .flatMap(({ lines }) => lines.filter((_, line) => !isVoice(rows[line])).flat())
    .join("")
    .replace(/\P{L}/gu, "")
    .toLowerCase();

/** Les portées, avec toutes les strophes sous les mêmes notes ; le refrain ne s’écrit qu’une fois. */
export function staffOf(tune: Tune, verses: number[]): StaffGroup[] {
  const laid = verses.filter((verse) => isLaid(tune, verse));
  let first = 0;
  return tune.groups.map((group, index) => {
    const start = first;
    first += group.bars.length;
    let own = 0;
    const plan = rowsOf(group).flatMap((row, line): Line[] => {
      const written = (bar: number) => group.bars[bar].lines[line];
      if (isVoice(row)) return [{ row, read: written }];
      if (row === "r") return [{ row: { refrain: true }, read: written }];
      const rank = own++;
      const only = group.verses?.[rank];
      if (only !== undefined) return [{ row: { verse: only, alone: true }, read: written }];
      return laid.map((verse) => ({
        row: { verse },
        read: (bar) => tune.verses[verse]?.[start + bar][rank] ?? written(bar),
      }));
    });
    return {
      rows: plan.map(({ row }) => row),
      bars: group.bars.map((bar, rank) => ({ ...bar, lines: plan.map(({ read }) => read(rank)) })),
      opensRefrain:
        group.rows.includes("r") &&
        !tune.groups[index - 1]?.rows.includes("r") &&
        lettersOf(group) !== CLOSING,
      cue: group.cue,
      heading: [group.time, group.mood].filter(Boolean).join(" · ") || undefined,
    };
  });
}
