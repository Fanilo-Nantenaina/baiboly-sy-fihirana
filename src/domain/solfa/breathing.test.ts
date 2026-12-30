import { describe, expect, it } from "vitest";
import { breathing } from "./breathing";
import { perform, type SungNote } from "./performance";
import type { Tune } from "./score";

const line = "d r m f".split(" ");
const tuneOf = (words: string[], rows = "SBw"): Tune => ({
  key: "C",
  time: "4/4",
  mood: "",
  verses: {},
  groups: [
    {
      rows,
      bars: [0, 4].map((from) => ({
        beats: " :|:",
        lines: [...rows].map((row) => (row === "w" ? words.slice(from, from + 4) : line)),
      })),
    },
  ],
});
const cutsOf = (tune: Tune, voice: string) => {
  const plain = perform(tune);
  const own = ({ notes }: { notes: SungNote[] }) => notes.filter((note) => note.voice === voice);
  const breathed = own(breathing(tune, plain, [1]));
  return own(plain).flatMap((note, at) => (breathed[at].length < note.length ? [at] : []));
};

describe("la respiration du chœur", () => {
  it("suit la ponctuation, et la voix la plus grave tient", () => {
    const tune = tuneOf(["Ry", "To-", "mpo", "ô ;", "vo-", "nje-", "o", "re !"]);
    expect(cutsOf(tune, "S")).toEqual([3]);
    expect(cutsOf(tune, "B")).toEqual([]);
  });

  it("ne hache pas une phrase courte à chaque virgule", () => {
    const tune = tuneOf(["He,", "To-", "mpo,", "ô,", "vo-", "nje-", "o,", "re !"]);
    expect(cutsOf(tune, "S")).toEqual([3]);
  });

  it("respire au milieu d’un temps, avant la syllabe qui suit le signe", () => {
    const tune = tuneOf(["Ry", "To-", "mpo", "ô ! *I*-", "za-", "hay", "e-", "to"]);
    tune.groups[0].bars[0].lines[0] = ["d", "r", "m", "f.s"];
    expect(cutsOf(tune, "S")).toEqual([3]);
  });

  it("laisse un soliste d’un seul souffle", () => {
    expect(cutsOf(tuneOf(["a", "b", "c", "d ;", "e", "f", "g", "h"], "Sw"), "S")).toEqual([]);
  });
});
