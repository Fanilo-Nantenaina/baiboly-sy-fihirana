import { describe, expect, it } from "vitest";
import { hymnsMatching } from "./hymnFilter";

const hymn = (number: number, first_line: string, author: string | null) => ({
  number,
  mark: String(number),
  first_line,
  author,
  section: null,
});
const index = [
  hymn(68, "Re tokoa ny feon’anjely", "W.E. Cousins"),
  hymn(448, "Ry Tompo ô, tariho", null),
  hymn(602, "Ry Andriamanitry ny famonjena", "Hira anglikana"),
  hymn(703, "Jesosy Tompo", null),
];
const found = (asked: string) => hymnsMatching(index, asked).map(({ number }) => number);

describe("hymn filter", () => {
  it("finds a hymn by its number, its first line or its author", () => {
    expect(found("60")).toEqual([602]);
    expect(found("tokoa")).toEqual([68]);
    expect(found("cousins")).toEqual([68]);
  });

  it("does not ask for the accents", () => {
    expect(found(" tompo o")).toEqual([448]);
  });

  it("takes either name of Jesus for the other", () => {
    for (const asked of ["Jesoa", "jesos", "Jesosy tompo"]) expect(found(asked)).toEqual([703]);
  });

  it("keeps the whole book as long as nothing is asked", () => {
    expect(found(" ")).toEqual([68, 448, 602, 703]);
  });
});
