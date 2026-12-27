import { expect, it } from "vitest";
import { shownFrom, stillShown } from "./shownDay";

const day = (day: number, month = 12) => ({ year: 2026, month, day });

it("keeps the Sunday one was looking at", () => {
  const ahead = shownFrom({ year: 2027, month: 1, day: 10 }, day(27));
  expect(stillShown(ahead, day(29))).toEqual(ahead);
  const former = shownFrom(day(29, 11), day(27), "backward");
  expect(stillShown(former, day(29))).toEqual(former);
});

it("moves on once the day shown is over", () => {
  expect(stillShown(shownFrom(day(27), day(26)), day(28)).from).toEqual(day(28));
});

it("starts from today", () => {
  expect(stillShown(null, day(27))).toEqual(shownFrom(day(27), day(27)));
});
