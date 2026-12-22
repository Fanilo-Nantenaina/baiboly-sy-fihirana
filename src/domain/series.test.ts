import { expect, it } from "vitest";
import { seriesLabel } from "./series";

it("names the series that share the same readings", () => {
  expect([[2], [1, 2], [1, 2, 3]].map(seriesLabel)).toEqual([
    "Andiany II",
    "Andiany I sy II",
    "Andiany I, II ary III",
  ]);
});
