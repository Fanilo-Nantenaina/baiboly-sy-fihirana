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
  const pitchesOf = (played: Performance) => (at: number) =>
    new Set(
      played.notes
        .filter(({ start, length }) => start <= at && start + length > at)
        .map(({ height }) => ((height % 12) + 12) % 12),
    );

  it("mènent à la suite sans note que l’air ne chante pas", () => {
    const pitches = pitchesOf(dress(waiting));
    expect(pitches(2.5)).not.toContain(6);
    expect(pitches(3.75)).toEqual(new Set([7, 2, 11]));
    expect(pitches(4)).toEqual(new Set([0, 4, 7]));
  });

  it("passent par la dominante de la dominante quand l’air chante sa note tout près", () => {
    const coloured = tuneOf("SATB", [
      "r' - - - m' - - -",
      "s - - - s - fi -",
      "d - - - d - - -",
      "d - - - d, - - -",
    ]);
    const pitches = pitchesOf(dress(coloured));
    expect(pitches(2.5)).toEqual(new Set([9, 2, 0, 6]));
    expect(pitches(3.75)).toEqual(new Set([7, 2, 11]));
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

  it("laissent tenir l’accord qu’une levée reprend tel quel", () => {
    const lifted = tuneOf("SATB", [
      "s - - m s - - -",
      "m - - d m - - -",
      "d' - - s d' - - -",
      "d - - d d - - -",
    ]);
    expect(line(dress(lifted), "B")).toEqual(line(perform(lifted), "B"));
  });

  it("ne posent pas la basse sur la quinte d’un accord parfait", () => {
    const lines = ["m m - - m - - -", "d d - - d - - -", "m s - - s - - -", "s, d - - d - - -"];
    const played = dress(tuneOf("SATB", lines, "P=84"));
    const bass = played.notes.filter(({ voice, added }) => voice === "B" && added);
    expect(bass.length).toBeGreaterThan(0);
    for (const { start, height } of bass) {
      const others = played.notes.filter(
        (note) => note.voice !== "B" && note.start <= start && note.start + note.length > start,
      );
      const isFifthBelow = others.every((note) =>
        [0, 5, 9].includes((note.height - height + 120) % 12),
      );
      expect(isFifthBelow).toBe(false);
    }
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

  it("ne contredisent pas le « fa » que la mélodie vient de quitter", () => {
    const lines = ["f - - l s - - -", "r - - - r - - -", "l - - - t - - -", "d - r - s, - - -"];
    const raised = dress(tuneOf("SATB", lines)).notes.filter(
      ({ added, height }) => added && ((height % 12) + 12) % 12 === 6,
    );
    expect(raised).toEqual([]);
  });

  it("résolvent la septième en descendant, et rejoignent la note écrite sans saut", () => {
    const tune = tuneOf("SATB", [
      "s, - - - - - d l,",
      "m, - - - - - s, f,",
      "d - - - - - m d",
      "d - l, - - - d f,",
    ]);
    expect(line(dress(tune), "A").slice(1, 3)).toEqual([
      [3, -7],
      [4, -8],
    ]);
    for (const played of [dress(tune), dress(waiting)])
      for (const voice of ["A", "T"] as const) {
        const own = played.notes
          .filter((note) => note.voice === voice)
          .sort((one, other) => one.start - other.start);
        own.slice(1).forEach((note, rank) => {
          const leap = Math.abs(note.height - own[rank].height);
          if (own[rank].added && !note.added) expect(leap).toBeLessThanOrEqual(4);
        });
      }
  });

  it("regroupent les temps vifs sans enjamber un appui", () => {
    const held = (first: string) => [first, "-", "-", "-", "-", "-"];
    const tune: Tune = {
      ...waiting,
      time: "6/8",
      mood: "P=180",
      groups: [
        {
          rows: "SATB",
          bars: [
            { beats: " ::|::", lines: ["f'", "l", "d'", "f"].map(held) },
            { beats: " ::|::", lines: ["m'", "s", "d'", "d"].map(held) },
          ],
        },
      ],
    };
    const added = dress(tune).notes.filter((note) => note.added);
    expect(new Set(added.map(({ start }) => start))).toEqual(new Set([3]));
  });

  it("laissent l’appui à la note écrite", () => {
    const accented = tuneOf("SAB", ["s - - s s - - -", "m - - r m - - -", "d - - f d - - -"]);
    expect(line(dress(accented), "B").map(([start]) => start)).toEqual([0, 3, 4]);
    const weak = tuneOf("SAB", ["s - s - s - - -", "m - r - m - - -", "d - f - d - - -"]);
    expect(
      line(dress(weak), "B")
        .slice(0, 4)
        .map(([start]) => start),
    ).toEqual([0, 1, 1.5, 2]);
  });

  it("ne doublent pas à l’octave le pas d’une autre voix", () => {
    const tune = tuneOf("SAB", ["r' - - - d' - - -", "t - - - s - - -", "s - - - d - - -"]);
    expect(line(dress(tune), "B")).toEqual([
      [0, 7 - 12],
      [4, -12],
    ]);
  });

  it("ne croisent pas une voix qui se divise", () => {
    const bassUnder = (melody: string, tenor: string) => {
      const rows = [melody, "m - - - m - - -", "d' - - - d' - - -", tenor, "s, - - - d - - -"];
      const { notes } = dress(tuneOf("SATTB", rows));
      return notes.some(({ added, voice }) => added && voice === "B");
    };
    for (const melody of ["s - - - s - - -", "s f m r m - - -"]) {
      expect(bassUnder(melody, "s - - - s - - -")).toBe(true);
      expect(bassUnder(melody, "s, - - - s, - - -")).toBe(false);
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
