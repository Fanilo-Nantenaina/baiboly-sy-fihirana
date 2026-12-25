import { expect, it } from "vitest";
import { formatDay, plusMonths } from "./dates";

it("writes a day in Malagasy", () => {
  expect(formatDay({ year: 2027, month: 1, day: 10 })).toBe("Alahady 10 Janoary 2027");
  expect(formatDay({ year: 2026, month: 12, day: 25 })).toBe("Zoma 25 Desambra 2026");
});

it("walks from month to month across the years", () => {
  expect(plusMonths({ year: 2026, month: 12 }, 1)).toEqual({ year: 2027, month: 1 });
  expect(plusMonths({ year: 2027, month: 1 }, -1)).toEqual({ year: 2026, month: 12 });
  expect(plusMonths({ year: 2027, month: 6 }, -12)).toEqual({ year: 2026, month: 6 });
});
