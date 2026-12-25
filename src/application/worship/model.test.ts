import { expect, it } from "vitest";
import { NOTHING_PREPARED, remember, worshipKey, type Preparations } from "./model";

it("keeps the latest services only", () => {
  let all: Preparations = {};
  for (let day = 10; day < 30; day++) {
    all = remember(all, worshipKey(`2027-01-${day}`, "flm"), NOTHING_PREPARED);
  }
  expect(Object.keys(all)).toHaveLength(12);
  expect(Object.keys(all)[0]).toBe("2027-01-18 flm");
});
