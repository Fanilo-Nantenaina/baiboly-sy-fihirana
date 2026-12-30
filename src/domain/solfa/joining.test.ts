import { describe, expect, it } from "vitest";
import { dominantBetween, swayOf, triadOf } from "./harmony";
import { concluded, joined } from "./joining";
import { endOf, perform } from "./performance";
import type { Tune } from "./score";

const beats = (first: string) => [first, "-", "-", "-"];
/** Deux mesures à quatre voix, qui commencent et finissent sur l’accord de « do ». */
const choir: Tune = {
  key: "C",
  time: "4/4",
  mood: "",
  verses: {},
  groups: [
    {
      rows: "SATB",
      bars: [
        { beats: " :|:", lines: [beats("s"), beats("m"), beats("d'"), beats("d")] },
        {
          beats: " :|:",
          lines: [
            ["r", "-", "d", "-"],
            ["t,", "-", "s,", "-"],
            ["f", "-", "m", "-"],
            ["s,", "-", "d,", "-"],
          ],
        },
      ],
    },
  ],
};
const whole = perform(choir);
const chordAt = (notes: typeof whole.notes, at: number) =>
  notes
    .filter(({ start, length }) => start <= at && start + length > at)
    .map(({ height }) => height)
    .sort((one, other) => other - one);

describe("l’harmonie qui relie", () => {
  it("reconnaît un accord parfait sur sa basse", () => {
    expect(triadOf([0, 4, 7, 12])).toEqual({ root: 0, third: 4 });
    expect(triadOf([9, 12, 16])).toEqual({ root: 9, third: 3 });
    expect(triadOf([4, 7, 12])).toBeUndefined();
    expect(triadOf([0, 4, 10])).toBeUndefined();
  });

  it("mène à la tonique par la septième de dominante, sans saut", () => {
    const from = [12, 7, 4, -12];
    const chord = dominantBetween(from, from)!;
    expect(new Set(chord.map((height) => ((height % 12) + 12) % 12))).toEqual(new Set([11, 7, 5]));
    chord.slice(0, 3).forEach((height, voice) => {
      expect(Math.abs(height - from[voice])).toBeLessThanOrEqual(4);
    });
    expect(dominantBetween(from, [9, 5, 0, -7])).toBeUndefined();
    expect(dominantBetween([12, 0], [12, 0])).toBeUndefined();
  });

  it("va à la sous-dominante et en revient, en majeur et en mineur", () => {
    const major = swayOf([0, 4, 7]);
    expect([0, 4, 7].map(major).map((it) => it?.away)).toEqual([undefined, 5, 9]);
    const minor = swayOf([9, 12, 16]);
    expect([9, 12, 16].map(minor).map((it) => it?.away)).toEqual([undefined, 14, 17]);
    expect(swayOf([0, 4, 10])(10)).toEqual({ away: 9, home: 7, late: false });
  });
});

describe("un passage lié au suivant", () => {
  const led = joined(choir, whole, whole, false);

  it("tient son dernier accord, puis un autre mène à la musique, sur la même pulsation", () => {
    expect(led.length).toBe(8 + 1);
    expect(chordAt(led.notes, 7.5)).toEqual([0, -5, -8, -24]);
    expect(chordAt(led.notes, 8.5)).toHaveLength(4);
    expect(chordAt(led.notes, 8.5)).not.toEqual(chordAt(led.notes, 7.5));
    expect(led.steps.map(({ at }) => at)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
  });

  it("s’éteint peu à peu avant une strophe, qui entre sur un temps", () => {
    const { notes, length } = joined(choir, whole, whole, true);
    expect(length).toBe(9);
    expect(chordAt(notes, 7.6)).toEqual([0, -5, -8, -24]);
    expect(chordAt(notes, 8.8)).toEqual([]);
    const levels = notes[notes.length - 1].levels!;
    levels.slice(1).forEach((level, rank) => {
      expect(level).toBeLessThanOrEqual(levels[rank]);
      expect(20 * Math.log10(level / levels[rank])).toBeGreaterThan(-8);
    });
  });

  it("rend une seconde d’un long accord à la respiration", () => {
    const long = perform({
      ...choir,
      groups: [{ ...choir.groups[0], bars: choir.groups[0].bars.slice(0, 1) }],
    });
    const { notes, length } = joined(choir, long, whole, true);
    expect(length).toBe(4);
    expect(endOf({ notes, steps: [], length }) * (60 / 84)).toBeLessThan(2.56);
  });

  it("sonne jusqu’à la première note d’une musique qui entre en levée", () => {
    const late = { ...whole, notes: whole.notes.map((it) => ({ ...it, start: it.start + 0.5 })) };
    const { notes, length } = joined(choir, whole, late, false);
    expect(endOf({ notes, steps: [], length })).toBe(length + 0.5);
  });

  it("se conclut par la sous-dominante, et retrouve son accord", () => {
    const end = concluded(choir, whole);
    expect(end.turn).toBe(8);
    expect(chordAt(end.notes, 9)).toEqual([0, -3, -7, -24]);
    expect((end.length - end.turn) * (60 / 84)).toBeLessThan(6.5);
    expect(chordAt(end.notes, end.length - 1)).toEqual([0, -5, -8, -24]);
  });
});
