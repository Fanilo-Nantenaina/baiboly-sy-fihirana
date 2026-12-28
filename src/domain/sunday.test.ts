import { describe, expect, it } from "vitest";
import { dayEntries, dayPosition, dayReferences, knownReadings, readingChoices } from "./sunday";
import type { DayReadings, NamedReading } from "./types";

const READINGS: NamedReading[] = [
  { kind: "Testamenta Taloha", reference: "Jer. 33.14-18", hymns: [] },
  { kind: "Epistily", reference: "Rom. 13.11-14", hymns: [378, 42] },
  { kind: "Filazantsara", reference: "Mat. 21.1-9", hymns: [42, 38] },
];

describe("sunday", () => {
  it("follows the page: each reading, then its hymns", () => {
    expect(dayEntries(READINGS).map(({ query }) => query)).toEqual([
      "Jer. 33.14-18",
      "Rom. 13.11-14",
      "378",
      "42",
      "Mat. 21.1-9",
      "42",
      "38",
    ]);
  });

  it("finds the touched item, even a hymn listed twice", () => {
    expect(dayPosition(READINGS, 0)).toBe(0);
    expect(dayPosition(READINGS, 1, 1)).toBe(3);
    expect(dayPosition(READINGS, 2)).toBe(4);
    expect(dayPosition(READINGS, 2, 0)).toBe(5);
  });

  it("skips a text this Bible does not have", () => {
    const [first, ...others] = READINGS;
    const readings = [{ ...first, absent: true }, ...others];
    expect(dayEntries(readings)[0].query).toBe("Rom. 13.11-14");
    expect(dayPosition(readings, 1, 0)).toBe(1);
  });

  it("keeps together the texts one chooses from", () => {
    const gospel = (reference: string): NamedReading => ({
      kind: "Filazantsara",
      reference,
      hymns: [],
      alternative: true,
    });
    const sermon = { kind: "Toriteny", reference: "Lio. 1:68-75", hymns: [] };
    const readings = [READINGS[1], gospel("Lio. 2:33-40"), gospel("Lio. 2:25-32"), sermon];
    expect(readingChoices(readings).map((texts) => texts.length)).toEqual([1, 2, 1]);
    expect(dayReferences([...readings, { ...sermon, kind: "Filazantsara" }])).toEqual([
      ["Rom. 13.11-14"],
      ["Lio. 2:33-40", "Lio. 2:25-32"],
      ["Lio. 1:68-75"],
    ]);
  });

  it("keeps back what depends on an unknown series", () => {
    const [first, ...others] = READINGS;
    const day: DayReadings = {
      celebration: { date: { year: 2026, month: 12, day: 27 }, name: "", liturgical_year: 2027 },
      theme: null,
      cycle: null,
      series: 1,
      readings: [{ ...first, in_series: true }, ...others],
      notes: [],
      groups: [[1], [2]],
    };
    expect(knownReadings(day, false)).toHaveLength(2);
    expect(knownReadings(day, true)).toHaveLength(3);
    expect(knownReadings({ ...day, groups: [] }, false)).toHaveLength(3);
  });
});
