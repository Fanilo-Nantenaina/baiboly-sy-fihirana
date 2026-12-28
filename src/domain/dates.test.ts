import { expect, it } from "vitest";
import { plusMonths } from "./dates";

it("walks from month to month across the years", () => {
  expect(plusMonths({ year: 2026, month: 12 }, 1)).toEqual({ year: 2027, month: 1 });
  expect(plusMonths({ year: 2027, month: 1 }, -1)).toEqual({ year: 2026, month: 12 });
  expect(plusMonths({ year: 2027, month: 6 }, -12)).toEqual({ year: 2026, month: 6 });
});
