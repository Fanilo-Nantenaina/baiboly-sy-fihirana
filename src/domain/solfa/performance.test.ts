import { describe, expect, it } from "vitest";
import { pacesOf, paceOf } from "./pace";
import { barStarts, momentOf, perform, stepAt, trailOf } from "./performance";
import { openingOf, type Bar, type Ending, type Group, type Tune, type Voice } from "./score";

const bar = (lines: string[][], more: Partial<Bar> = {}): Bar => ({
  beats: " :".padEnd(lines[0].length, ":").slice(0, lines[0].length),
  lines,
  ...more,
});
const tuneOf = (groups: Group[], more: Partial<Tune> = {}): Tune => ({
  key: "F",
  time: "2/4",
  mood: "",
  verses: {},
  credits: [],
  groups,
  ...more,
});
const heard = (tune: Tune, voice: Voice, trail?: [number, number][]) =>
  perform(tune, trail)
    .notes.filter((note) => note.voice === voice)
    .map(({ height, start, length }) => [height, start, length]);

describe("a tune", () => {
  const tune = tuneOf([
    {
      rows: "SBw",
      bars: [
        bar([
          ["d", "m.,f"],
          ["d", ""],
          ["Ny", "lani-"],
        ]),
        bar(
          [
            ["-", "(r)s"],
            ["", "d,"],
            ["", ""],
          ],
          { keys: [[1, "C"]] },
        ),
      ],
    },
  ]);

  it("holds a note across the bar and changes key on its own beat", () => {
    expect(barStarts(tune)).toEqual([0, 2]);
    expect(perform(tune).length).toBe(4);
    expect(heard(tune, "S")).toEqual([
      [0, 0, 1],
      [4, 1, 0.75],
      [5, 1.75, 1.25],
      [2, 3, 1],
    ]);
    expect(heard(tune, "B").map(([height]) => height)).toEqual([-12, -29]);
  });

  it("seats the new key an octave away when the score says so", () => {
    const [group] = tune.groups;
    const [first, last] = group.bars;
    const lower = { ...last, keys: [[1, "C", -1]] satisfies Bar["keys"] };
    const seated = tuneOf([{ ...group, bars: [first, lower] }]);
    expect(heard(seated, "S").at(-1)).toEqual([-10, 3, 1]);
  });

  it("keeps two lines of the same voice apart, and sings the voice above the melody", () => {
    const split = tuneOf([
      { rows: "DTT", bars: [bar([["d'"], ["d"], ["m"]]), bar([["-"], ["r"], ["-"]])] },
    ]);
    expect(heard(split, "D")).toEqual([[12, 0, 2]]);
    expect(heard(split, "T")).toEqual([
      [-12, 0, 1],
      [-8, 0, 2],
      [-10, 1, 1],
    ]);
  });

  it("holds a pause one beat longer in every voice", () => {
    const paused = tuneOf([
      {
        rows: "SB",
        bars: [
          bar(
            [
              ["d.r", "m"],
              ["d", "s,"],
            ],
            { signs: [["fermata", 0]] },
          ),
        ],
      },
    ]);
    expect(perform(paused).length).toBe(3);
    expect(heard(paused, "S")).toEqual([
      [0, 0, 1.5],
      [2, 1.5, 0.5],
      [4, 2, 1],
    ]);
    expect(heard(paused, "B")).toEqual([
      [-12, 0, 2],
      [-17, 2, 1],
    ]);
  });

  it("holds a pause at the end of its beat when the melody slurs through it", () => {
    const slurred = tuneOf([
      {
        rows: "SA",
        bars: [
          bar(
            [
              ["<d.r>", "m"],
              ["m.,f", "s"],
            ],
            { signs: [["fermata", 0]] },
          ),
        ],
      },
    ]);
    expect(heard(slurred, "S")).toEqual([
      [0, 0, 0.5],
      [2, 0.5, 1.5],
      [4, 2, 1],
    ]);
    expect(heard(slurred, "A")).toEqual([
      [4, 0, 0.75],
      [5, 0.75, 1.25],
      [7, 2, 1],
    ]);
  });

  it("lets the pickup of a repeat take the place of a beat the sheet leaves empty", () => {
    const repeated = tuneOf([
      {
        rows: "SB",
        bars: [
          bar(
            [
              ["d", "-"],
              ["d", "-"],
            ],
            { rest: 1 },
          ),
          { beats: ":", lines: [["m"], ["d"]] },
          bar([
            ["s", "s"],
            ["d", "d"],
          ]),
        ],
      },
    ]);
    expect(heard(repeated, "S")).toEqual([
      [0, 0, 1],
      [4, 1, 1],
      [7, 2, 1],
      [7, 3, 1],
    ]);
    expect(
      heard(repeated, "S", [
        [0, 2],
        [3, 5],
      ]),
    ).toEqual([
      [0, 0, 2],
      [7, 2, 1],
      [7, 3, 1],
    ]);
  });

  it("gives a recited note the time of its words, pause included", () => {
    const recited = tuneOf([
      {
        rows: "S",
        bars: [bar([["s,", "d"]], { signs: [["fermata", 0]], recited: [[0, 4]] })],
      },
    ]);
    expect(heard(recited, "S")).toEqual([
      [-5, 0, 4],
      [0, 4, 1],
    ]);
  });
});

describe("a line end sung as the choir adorns it", () => {
  const ending = { from: 1, lines: { S: ["m", "-", "-"], T: ["d", "-.r", "d.r"] } };
  const tuneWith = (own: Partial<Ending> = {}) =>
    tuneOf([
      {
        rows: "ST",
        bars: [
          bar(
            [
              ["d", "m"],
              ["d", "d"],
            ],
            { ending: { ...ending, ...own } },
          ),
          bar([
            ["s", "-"],
            ["m", "-"],
          ]),
        ],
      },
    ]);

  it("lasts longer than written, and the next line waits for it", () => {
    const { notes, steps, length } = perform(tuneWith(), undefined, true);
    const own = (voice: Voice) =>
      notes.filter((note) => note.voice === voice).map((note) => [note.start, note.length]);
    expect(own("S")).toEqual([
      [0, 1],
      [1, 3],
      [4, 2],
    ]);
    expect(own("T")).toEqual([
      [0, 1],
      [1, 1.5],
      [2.5, 0.5],
      [3, 0.5],
      [3.5, 0.5],
      [4, 2],
    ]);
    expect(steps.map(({ beat }) => beat)).toEqual([0, 1, 1, 1, 2, 3]);
    expect(length).toBe(6);
  });

  it("adds notes as strong as the song, unless the score softens them", () => {
    const addedTo = (tune: Tune) => perform(tune, undefined, true).notes.filter((it) => it.added);
    expect(addedTo(tuneWith()).map(({ start, levels }) => [start, levels])).toEqual([
      [2.5, undefined],
      [3, undefined],
      [3.5, undefined],
    ]);
    expect(addedTo(tuneWith({ force: 0.65 })).every(({ levels }) => levels![0] === 0.65)).toBe(
      true,
    );
  });

  it("breathes before the next line as long as the score says", () => {
    const tune = tuneWith({ breath: 400 });
    const { notes } = perform(tune, undefined, true);
    expect(notes[notes.length - 1].start).toBeCloseTo(4 + (0.4 * pacesOf(tune)[0]) / 60);
  });

  it("stays as written without ornaments, or when the path stops before its end", () => {
    const plain = perform(tuneWith());
    expect(plain.length).toBe(4);
    expect(plain.notes.some(({ added, settled }) => added || settled)).toBe(false);
    expect(perform(tuneWith(), [[0, 1]], true).length).toBe(1);
  });

  it("makes the note it holds from before its own, so that nothing is added over it", () => {
    const ending = { from: 1, lines: { S: ["-", "-"], T: ["-", "r"] } };
    const held = tuneOf([
      {
        rows: "ST",
        bars: [
          bar(
            [
              ["d", "m"],
              ["d", "d"],
            ],
            { ending },
          ),
        ],
      },
    ]);
    const first = (isAdorned: boolean) => perform(held, undefined, isAdorned).notes[0];
    expect([first(true).length, first(true).settled]).toEqual([3, true]);
    expect(first(false).settled).toBeUndefined();
  });

  it("comes only before the line it leads to", () => {
    const tune = tuneWith({ before: 0 });
    const twice = perform(
      tune,
      [
        [0, 2],
        [0, 4],
      ],
      true,
    );
    const added = twice.notes.filter((note) => note.added).map(({ start }) => start);
    expect(added).toEqual([2.5, 3, 3.5]);
    expect(twice.length).toBe(8);
  });
});

describe("the path of a stanza", () => {
  const notes = ["d", "r", "m", "f"];
  const tune = tuneOf([{ rows: "S", bars: [bar([notes.slice(0, 2)]), bar([notes.slice(2)])] }], {
    routes: {
      "*": [[0, 4]],
      2: [[2, 4]],
      last: [
        [0, 4],
        [0, 2],
      ],
    },
  });

  it("depends on the stanza, and on being the last", () => {
    expect(trailOf(tune, 1, false)).toEqual([[0, 4]]);
    expect(trailOf(tune, 2, false)).toEqual([[2, 4]]);
    expect(trailOf(tune, 2, true)).toEqual(tune.routes?.last);
    expect(trailOf(tuneOf([]), 1, true)).toBeUndefined();
  });

  it("goes back to the beginning, and tells which written beat is sung", () => {
    const sung = perform(tune, trailOf(tune, 3, true));
    expect(sung.notes.map(({ height }) => height)).toEqual([0, 2, 4, 5, 0, 2]);
    expect([0, 3.5, 4, 5.9].map((at) => stepAt(sung, at).beat)).toEqual([0, 3, 0, 1]);
    expect(momentOf(sung, 1)).toBe(1);
    expect(momentOf(perform(tune, trailOf(tune, 2, false)), 0)).toBe(0);
  });
});

describe("the pace", () => {
  it("follows the metronome, then the words, then the metre", () => {
    expect(paceOf("Miadana P=56", 6)).toBe(56);
    expect(paceOf("Miadanadana", 4)).toBe(76);
    expect(paceOf("Miadana", 4)).toBe(68);
    expect(paceOf("Miadana", 6)).toBeGreaterThan(paceOf("Miadana", 4));
    expect(paceOf("", 4)).toBe(84);
  });

  it("changes with each part of a piece", () => {
    const parts = tuneOf(
      [
        { rows: "S", bars: [bar([["d", "r"]])] },
        { rows: "S", bars: [bar([["m", "f"]])], mood: "P=60" },
        { rows: "S", bars: [bar([["s", "l"]])] },
      ],
      { mood: "P=120" },
    );
    expect(pacesOf(parts)).toEqual([120, 60, 60]);
    expect(perform(parts).length).toBe(10);
    expect(barStarts(parts)).toEqual([0, 2, 4]);
  });
});

describe("a tune as congregations sing it", () => {
  const written = tuneOf([{ rows: "S", bars: [bar([["d", "r"]])] }]);
  const sung = tuneOf([{ rows: "S", bars: [bar([["s.-,s", "-,l.-,f"]])] }], {
    pace: 108,
    heard: true,
  });

  it("opens before the tunes of the sheet", () => {
    expect(openingOf([written, sung])).toBe(1);
    expect(openingOf([written, written])).toBe(0);
  });

  it("keeps the pace of the recording", () => {
    expect(pacesOf(sung)).toEqual([108]);
  });

  it("enters between the beats", () => {
    expect(heard(sung, "S").map(([, start, length]) => [start, length])).toEqual([
      [0, 0.75],
      [0.75, 0.5],
      [1.25, 0.5],
      [1.75, 0.25],
    ]);
  });
});
