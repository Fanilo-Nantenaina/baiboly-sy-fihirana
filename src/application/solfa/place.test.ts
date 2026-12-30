import { expect, it } from "vitest";
import { movedTo, type Pass } from "./place";

const passOf = (start: number, beats: number[]): Pass => ({
  notes: [],
  steps: beats.map((beat, at) => ({ at, beat, length: 1 })),
  length: beats.length,
  turn: 0,
  sung: true,
  breath: 0,
  start,
});
/* La fin du vers, au troisième temps, dure deux temps de plus quand elle s’orne. */
const plain = [passOf(0, [0, 1, 2, 3, 4]), passOf(5, [0, 1])];
const adorned = [passOf(0, [0, 1, 2, 2, 2, 3, 4]), passOf(7, [0, 1])];

it("garde le même temps écrit quand les ornements se mettent ou se coupent", () => {
  expect(movedTo(plain, adorned, 0)).toBe(0);
  expect(movedTo(plain, adorned, 1.5)).toBe(1.5);
  expect(movedTo(plain, adorned, 3.5)).toBe(5.5);
  expect(movedTo(plain, adorned, 6.25)).toBe(8.25);
  expect(movedTo(adorned, plain, 5.5)).toBe(3.5);
  expect(movedTo(adorned, plain, 8.25)).toBe(6.25);
});

it("repart du début quand le passage n’existe plus", () => {
  expect(movedTo(plain, [passOf(0, [0, 1])], 6)).toBe(0);
});
