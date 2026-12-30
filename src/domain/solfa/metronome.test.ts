import { describe, expect, it } from "vitest";
import { countIn, placesOf } from "./metronome";
import type { Tune } from "./score";

/** Chaque chaîne est un groupe : ses mesures, une barre oblique entre elles. */
const tuneOf = (time: string, ...groups: (string | { bars: string; time: string })[]): Tune => ({
  key: "C",
  time,
  mood: "",
  credits: [],
  verses: {},
  groups: groups.map((group) => {
    const { bars, ...more } = typeof group === "string" ? { bars: group } : group;
    const written = bars.split("/").map((beats) => ({ beats, lines: [[...beats].map(() => "d")] }));
    return { rows: "S", bars: written, ...more };
  }),
});
const SHORT = { strong: "F", middle: "m", weak: "." };
const heard = (tune: Tune) =>
  placesOf(tune)
    .map(({ accent }) => SHORT[accent])
    .join("");
const counted = (tune: Tune, beat: number) =>
  countIn(placesOf(tune)[beat])
    .map((accent) => SHORT[accent])
    .join("");

describe("the metronome", () => {
  it("stresses the first beat, then the middle of the bar", () => {
    expect(heard(tuneOf("4/4", " :|:/ :|:"))).toBe("F.m.F.m.");
    expect(heard(tuneOf("3/4", " ::/ ::"))).toBe("F..F..");
  });

  it("knows a pickup, whatever sign opens it", () => {
    expect(heard(tuneOf("4/4", ":/ :|:"))).toBe(".F.m.");
    expect(heard(tuneOf("4/4", " :/ :|:/ :/ :"))).toBe("m.F.m.F.m.");
  });

  it("goes on with the bar a double line has cut", () => {
    expect(heard(tuneOf("3/4", " ::/ :", " / ::"))).toBe("F..F..F..");
  });

  it("follows the bars when their size changes", () => {
    expect(heard(tuneOf("4/4", " :|:/ ::/ ::"))).toBe("F.m.F..F..");
    expect(heard(tuneOf("4/4", " ::|::/ ::|::"))).toBe("F..m..F..m..");
    expect(heard(tuneOf("4/4", " :|:/ :", { bars: " ::/ ::", time: "3/4" }))).toBe("F.m.F.F..F..");
  });

  it("opens a bar at a strong beat written inside another, where the sheet forgot the line", () => {
    expect(heard(tuneOf("3/4", " :: ::/ ::"))).toBe("F..F..F..");
    expect(heard(tuneOf("4/4", ":/ :|/  :|:/ :|:"))).toBe(".F.m.F.m.F.m.");
  });

  it("takes a short bar that begins another metre for its pickup", () => {
    expect(heard(tuneOf("3/4", " ::/ ::", { bars: " / :/ :", time: "2/4" }))).toBe("F..F...F.F.");
  });

  it("counts one bar before the first beat, and only what precedes a long enough pickup", () => {
    expect(counted(tuneOf("4/4", " :|:/ :|:"), 4)).toBe("F.m.");
    expect(counted(tuneOf("4/4", ":/ :|:"), 0)).toBe("F.m");
    expect(counted(tuneOf("2/4", ":/ :"), 0)).toBe("F.F");
    expect(counted(tuneOf("4/4", " :|:/ :|:"), 2)).toBe("F.");
  });
});
