import { describe, expect, it } from "vitest";
import { courseOf } from "./course";
import type { Tune, Voice } from "./score";

/** Trois vers de quatre temps, dont la dernière note se tient deux temps. */
const verses = (rows: string, lines: string[][]): Tune => ({
  key: "C",
  time: "4/4",
  mood: "P=84",
  verses: {},
  groups: [
    {
      rows,
      bars: lines[0].map((_, bar) => ({
        beats: " :|:",
        lines: lines.map((line) => line[bar].split(" ")),
        double: true,
      })),
    },
  ],
});
const offering = verses("SATB", [
  ["d r m -", "m m r -", "d r d -", "s - - -"],
  ["s, s, s, -", "s, s, s, -", "s, s, m, -", "s, - - -"],
  ["m r d -", "d d t, -", "m r s, -", "m - - -"],
  ["d s, d -", "d d s, -", "d s, d, -", "d - - -"],
]);
const play = (tune: Tune, isAdorned = true) => courseOf(tune, [undefined], [[1]], isAdorned)[0];
const added = (tune: Tune, voice: Voice, from: number, to: number) =>
  play(tune)
    .notes.filter((it) => it.added && it.voice === voice && it.start >= from && it.start < to)
    .sort((one, other) => one.start - other.start)
    .map(({ height }) => height);

describe("ce qui se chante entre deux vers", () => {
  it("fait monter le ténor et la basse, puis redescendre, sur la dernière syllabe", () => {
    expect(added(offering, "T", 2, 4)).toEqual([-7, -5, -7]);
    expect(added(offering, "B", 2, 4)).toEqual([-10, -8, -10]);
    expect(added(offering, "S", 2, 4)).toEqual([]);
  });

  it("ne donne qu’une note quand le vers s’arrête en suspens", () => {
    expect(added(offering, "T", 6, 8)).toEqual([-13]);
    expect(added(offering, "B", 6, 8)).toEqual([-17]);
  });

  it("reprend les mêmes notes plus légères, à la mélodie et au ténor", () => {
    expect(added(offering, "S", 10, 12)).toEqual([2, 4, 2]);
    expect(added(offering, "T", 10, 12)).toEqual([-13, -12, -13]);
    const levels = (from: number) =>
      Math.max(
        ...play(offering)
          .notes.filter((it) => it.added && it.start >= from && it.start < from + 2)
          .map((it) => it.levels![0]),
      );
    expect(levels(10)).toBeLessThan(levels(2));
  });

  it("garde toutes les notes écrites et la place de chaque temps", () => {
    const [plain, full] = [play(offering, false), play(offering)];
    expect(plain.notes.some((note) => note.added)).toBe(false);
    expect(full.steps).toEqual(plain.steps);
    for (const { voice, height, start } of plain.notes)
      expect(full.notes).toContainEqual(expect.objectContaining({ voice, height, start }));
  });

  it("laisse le pasteur chanter seul, tel qu’il est écrit", () => {
    const pastor = verses("T", [["d r m -", "m m r -", "d r d -", "s - - -"]]);
    const leg = play(pastor);
    expect(leg).toEqual(play(pastor, false));
    expect(leg.notes.map(({ length }) => length).slice(-1)).toEqual([4]);
    expect(leg.notes.some((note) => note.added ?? note.levels)).toBe(false);
  });

  it("laisse le dernier accord s’éteindre", () => {
    const { notes, length } = play(offering);
    const last = notes.filter((it) => it.start + it.length > length - 0.5);
    expect(last.length).toBe(4);
    for (const { levels } of last) expect(levels![levels!.length - 1]).toBeLessThan(0.002);
  });
});
