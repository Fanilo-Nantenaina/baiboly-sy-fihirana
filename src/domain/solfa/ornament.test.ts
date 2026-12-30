import { describe, expect, it } from "vitest";
import { courseOf } from "./course";
import { ornamented } from "./ornament";
import { perform, type Performance } from "./performance";
import type { Tune, Voice } from "./score";

const tuneOf = (rows: string, lines: string[], mood = "P=120"): Tune => ({
  key: "C",
  time: "4/4",
  mood,
  verses: {},
  groups: [
    {
      rows,
      bars: [
        { beats: " :|:", lines: lines.map((it) => it.split(" ").slice(0, 4)) },
        { beats: " :|:", lines: lines.map((it) => it.split(" ").slice(4)) },
      ],
    },
  ],
});
const line = ({ notes }: Performance, voice: Voice) =>
  notes
    .filter((note) => note.voice === voice)
    .sort((one, other) => one.start - other.start)
    .map(({ start, height }) => [start, height]);
const dress = (tune: Tune) => ornamented(tune, perform(tune));

/** Un accord tenu, puis le retour à do. */
const waiting = tuneOf("SATB", [
  "r' - - - m' - - -",
  "s - - - s - - -",
  "d - - - d - - -",
  "d - - - d, - - -",
]);

describe("les ornements des longues tenues", () => {
  it("mènent à la suite par la dominante de la dominante, puis la dominante", () => {
    const played = dress(waiting);
    const pitches = (at: number) =>
      new Set(
        played.notes
          .filter(({ start, length }) => start <= at && start + length > at)
          .map(({ height }) => ((height % 12) + 12) % 12),
      );
    expect(pitches(2.5)).toEqual(new Set([9, 2, 0, 6]));
    expect(pitches(3.75)).toEqual(new Set([7, 2, 11]));
    expect(pitches(4)).toEqual(new Set([0, 4, 7]));
  });

  it("gardent la mélodie et toutes les notes écrites", () => {
    const plain = perform(waiting);
    const played = dress(waiting);
    expect(played.notes.filter(({ voice }) => voice === "S")).toEqual(
      plain.notes.filter(({ voice }) => voice === "S"),
    );
    for (const { voice, start, height } of plain.notes)
      expect(played.notes).toContainEqual(expect.objectContaining({ voice, start, height }));
  });

  it("mènent la basse par degrés vers une note éloignée", () => {
    const tune = tuneOf("SAB", ["s - - - s - - -", "m - - - s, - - -", "d - - - m - - -"]);
    const bass = line(dress(tune), "B");
    expect(bass.length).toBeGreaterThan(2);
    expect(bass[bass.length - 1]).toEqual([4, 4 - 12]);
  });

  it("laissent entendre la note écrite, même quand la basse a deux marches à combler", () => {
    const lines = ["s - s - s - s -", "m - m - m - m -", "d - f, - d - f, -"];
    const played = dress(tuneOf("SAB", lines, "P=200"));
    expect(played.notes.every(({ length }) => length > 0)).toBe(true);
    expect(line(played, "B").slice(0, 2)).toEqual([
      [0, -12],
      [2, -19],
    ]);
  });

  it("laissent le dernier repos, une voix seule et un air sans tenue", () => {
    const end = dress(waiting).notes.filter(({ start }) => start > 4);
    expect(end).toEqual([]);
    const alone = tuneOf("S", ["d - - - m - - -"]);
    expect(dress(alone)).toEqual(perform(alone));
    const busy = tuneOf("SAB", ["d r m f s f m r", "s, s, s, s, s, s, s, s,", "d t, d r m r d s,"]);
    expect(dress(busy).notes.some(({ added }) => added)).toBe(false);
  });

  it("laissent une voix tenir jusqu’au bout quand la basse repart seule", () => {
    const tune = tuneOf("SATB", [
      "s, - - - - - d l,",
      "m, - - - - - s, f,",
      "d - - - - - m d",
      "d - l, - - - d f,",
    ]);
    const called = dress(
      tuneOf("SATB", [
        "s, - - - - - - d",
        "m, - - - - - - s,",
        "d - - - - - - m",
        "d - - - s, - - d",
      ]),
    );
    for (const played of [dress(tune), called])
      for (const voice of ["A", "T"] as const) {
        const own = played.notes.filter((note) => note.voice === voice);
        const sung = own.reduce((total, { length }) => total + length, 0);
        expect(sung).toBeCloseTo(8);
      }
  });

  it("ne sonnent que si on les demande", () => {
    const tune = { ...waiting, frame: { again: [[0, 8]] as [number, number][] } };
    const added = (isAdorned: boolean) =>
      courseOf(tune, [undefined, undefined], [], isAdorned).flatMap(({ notes }) =>
        notes.filter((note) => note.added),
      );
    expect(added(false)).toEqual([]);
    expect(added(true).length).toBeGreaterThan(0);
  });
});
