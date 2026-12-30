import { expect, it } from "vitest";
import { FULL_VOLUMES, mixOf } from "./mix";
import { perform } from "./performance";
import { isSolo, type Tune, type Voice } from "./score";
import {
  hasRefrain,
  isLaid,
  isSung,
  runsOn,
  staffOf,
  turnsOf,
  versesOf,
  type StaffRow,
} from "./underlay";

const bar = (words: string[], double = false) => ({
  beats: " :",
  lines: [["d", "r"], words, ["d,", "s,"]],
  double,
});
const tune: Tune = {
  key: "C",
  time: "2/4",
  mood: "",
  credits: [],
  groups: [
    { rows: "SwB", bars: [bar(["Ry", "Ray"]), bar(["ma-", "sina"], true)] },
    { rows: "SrB", bars: [bar(["Mi-", "sao-"]), bar(["tra", "Anao"])] },
    { rows: "SrB", bars: [bar(["A-", "mena."])] },
  ],
  verses: { 2: [[["Ry", "Zana-"]], [["ka", "tia"]], [], [], []] },
};

it("empile les strophes sous les mêmes notes, numérotées", () => {
  const [group] = staffOf(tune, [1, 2]);
  expect(group.rows).toEqual(["S", { verse: 1 }, { verse: 2 }, "B"]);
  expect(group.bars[0].lines).toEqual([
    ["d", "r"],
    ["Ry", "Ray"],
    ["Ry", "Zana-"],
    ["d,", "s,"],
  ]);
});

it("n’écrit qu’une fois le refrain, et ne le nomme qu’à son début", () => {
  const [verse, refrain, amen] = staffOf(tune, [1, 2]);
  expect(refrain.rows).toEqual(["S", { refrain: true }, "B"]);
  expect(refrain.bars[1].lines[1]).toEqual(["tra", "Anao"]);
  expect([verse, refrain, amen].map(({ opensRefrain }) => opensRefrain)).toEqual([
    false,
    true,
    false,
  ]);
  expect(hasRefrain({ ...tune, groups: tune.groups.slice(0, 1) })).toBe(false);
});

it("ne chante que les voix, ni les strophes ni le refrain", () => {
  expect(new Set(perform(tune).notes.map(({ voice }) => voice))).toEqual(new Set(["S", "B"]));
});

it("nomme un « Amena » autrement qu’un refrain", () => {
  const closing = { ...tune, groups: [tune.groups[0], tune.groups[2]] };
  expect(staffOf(closing, [1])[1].opensRefrain).toBe(false);
});

it("nomme le refrain à sa place quand la strophe finit déjà sur des vers communs", () => {
  const [verse, shared, own] = tune.groups;
  const groups = [verse, { ...shared, refrain: false }, { ...own, refrain: true }];
  const named = staffOf({ ...tune, groups }, [1]).map(({ opensRefrain }) => opensRefrain);
  expect(named).toEqual([false, false, true]);
});

it("laisse sous la partition la strophe que la fiche ne sait pas poser", () => {
  expect(isLaid(tune, 3)).toBe(false);
  expect(staffOf(tune, [2, 3])[0].rows).toEqual(["S", { verse: 2 }, "B"]);
  expect(staffOf(tune, [3])[0].rows).toEqual(["S", "B"]);
  const bare = { ...tune, groups: [{ rows: "SB", bars: [] }], verses: {} };
  expect(isLaid(bare, 1)).toBe(false);
});

it("numérote les strophes qui se suivent, chacune sur ses notes", () => {
  const [first, second] = tune.groups;
  const groups = [
    { ...first, verses: [1] },
    { ...second, rows: "SwB", verses: [2] },
  ];
  const chain = { ...tune, groups, verses: {} };
  expect([runsOn(chain), runsOn(tune)]).toEqual([true, false]);
  expect(staffOf(chain, [1, 2, 3]).map(({ rows }) => rows[1])).toEqual([
    { verse: 1, alone: true },
    { verse: 2, alone: true },
  ]);
  expect([1, 2, 3].map((verse) => isLaid(chain, verse))).toEqual([true, true, false]);
});

it("sait quelle strophe l’air porte", () => {
  const third = { ...tune, lead: 3, verses: { 1: tune.verses[2] } };
  expect([1, 2, 3].map((verse) => isLaid(third, verse))).toEqual([true, false, true]);
  expect(staffOf(third, [1, 3])[0].bars[0].lines.slice(1, 3)).toEqual([
    ["Ry", "Zana-"],
    ["Ry", "Ray"],
  ]);
});

it("règle chaque voix, et n’en réveille aucune qu’on a fait taire", () => {
  const quiet = { ...FULL_VOLUMES, B: 0, A: 0.5 };
  const together = mixOf(quiet, "all", false);
  expect(together.B).toBe(0);
  expect(together.A).toBeCloseTo(together.S / 2);
  expect(mixOf(quiet, "S", false).S).toBeGreaterThan(together.S);
  expect(mixOf(quiet, "B", false).B).toBe(0);
});

it("dit quelles strophes l’air porte, et si une seule voix le chante", () => {
  expect(versesOf(tune)).toEqual([1, 2]);
  expect(versesOf({ ...tune, verses: {} })).toEqual([1]);
  const alone = { ...tune, groups: [{ rows: "Tw", bars: [], cue: "Mitodika" }], verses: {} };
  expect([isSolo(tune), isSolo(alone)]).toEqual([false, true]);
  expect(staffOf(alone, [1])[0].cue).toBe("Mitodika");
});

it("met sous le refrain les mots qu’une strophe y chante à elle seule", () => {
  const own = {
    ...tune,
    verses: { 2: [...tune.verses[2]!.slice(0, 2), [["Dia", "e-"]], [["to", "re"]], []] },
  };
  const [verse, refrain] = staffOf(own, [1, 2]);
  expect(refrain.rows).toEqual([
    "S",
    { refrain: true, except: [2] },
    { verse: 2, alone: true },
    "B",
  ]);
  expect(refrain.bars[0].lines.slice(1, 3)).toEqual([
    ["Mi-", "sao-"],
    ["Dia", "e-"],
  ]);
  const [, shared, special] = refrain.rows as Exclude<StaffRow, Voice>[];
  expect([isSung(shared, [1]), isSung(special, [1])]).toEqual([true, false]);
  expect([isSung(shared, [2]), isSung(special, [2])]).toEqual([false, true]);
  expect(isSung(verse.rows[1] as { verse: number }, [1])).toBe(true);
});

it("fait chanter à leur tour les strophes que la fiche n’écrit pas", () => {
  const [first, second] = tune.groups;
  const words = (one: string, other: string) => [[[one]], [[one]], [[other]], [[other]]];
  const chain = {
    ...tune,
    groups: [
      { ...first, verses: [1] },
      { ...second, rows: "SwB", verses: [2] },
    ],
    verses: { 3: words("Ka", ""), 4: words("", "Sy"), 5: words("Fa", "") },
  };
  expect(turnsOf(chain, [1, 2, 3, 4, 5])).toEqual([
    [1, 2],
    [3, 4],
    [5, 2],
  ]);
  expect(staffOf(chain, [1, 2, 3, 4, 5])[1].rows).toEqual([
    "S",
    { verse: 2, alone: true },
    { verse: 4, alone: true },
    "B",
  ]);
  expect(turnsOf(tune, [1, 2])).toEqual([[1], [2]]);
});

it("écrit à part l’ouverture que seule la première strophe chante", () => {
  const [verse] = tune.groups;
  const bars = [...verse.bars, ...verse.bars];
  const opened = {
    ...tune,
    groups: [{ ...verse, bars }],
    verses: { 2: [[["", ""]], [["", ""]], [["Ry", "Zana-"]], [["ka", "tia"]]] },
  };
  const [opening, rest] = staffOf(opened, [1, 2]);
  expect([opening.rows, opening.bars.length]).toEqual([["S", { verse: 1 }, "B"], 2]);
  expect(rest.rows).toEqual(["S", { verse: 1 }, { verse: 2 }, "B"]);
  expect(rest.bars[0].lines[2]).toEqual(["Ry", "Zana-"]);
});
