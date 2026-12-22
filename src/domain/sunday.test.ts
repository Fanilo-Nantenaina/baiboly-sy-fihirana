import { describe, expect, it } from "vitest";
import { dayEntries, dayPosition, type NamedReading } from "./sunday";

const READINGS: NamedReading[] = [
  { kind: "Testamenta Taloha", reading: { reference: "Jer. 33.14-18", hymns: [] } },
  { kind: "Epistily", reading: { reference: "Rom. 13.11-14", hymns: [378, 42] } },
  { kind: "Filazantsara", reading: { reference: "Mat. 21.1-9", hymns: [42, 38] } },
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
});
