import { describe, expect, it } from "vitest";
import type { NamedReading, Sunday } from "./types";
import { dayHymns, fill, hymnSlots, ordered, plainOrder, readingsOf } from "./worship";

const reading = (kind: string, hymns: number[] = []): NamedReading => ({
  kind,
  reference: "Jaona 1",
  hymns,
});

describe("worship", () => {
  it("fills the hymns of the board in the order of the service", () => {
    const sections = ordered([
      { title: "2. HIRA", steps: [], slots: [{ at: 0 }] },
      { title: "6. LEKSIONA", steps: [], slots: [{ at: 2, readings: ["Epistily"] }] },
      { title: "7. HIRA", steps: [], slots: [{ at: 0 }] },
      { title: "8. TSODRANO", steps: [] },
    ]);
    const slots = hymnSlots(sections);
    expect(slots).toEqual(["0.0", "2.0"]);
    expect(fill(slots, {}, "0.0", ["452", "37", "210"])).toEqual({ "0.0": "452", "2.0": "37" });
    expect(fill(slots, { "0.0": "452" }, "2.0", ["8"])).toEqual({ "0.0": "452", "2.0": "8" });
  });

  it("always leaves one more hymn to choose without a liturgy", () => {
    const day = [reading("Epistily"), reading("Filazantsara")];
    expect(hymnSlots(plainOrder(day, {}))).toEqual(["0.0"]);
    const chosen = plainOrder(day, { "0.0": "1", "0.2": "3" });
    expect(hymnSlots(chosen)).toHaveLength(4);
    expect(readingsOf(chosen[1].slots![0], day)).toEqual(day);
  });

  it("offers the hymns of the day once each", () => {
    const proposed = [[{ query: "ffpm 8", label: "Fihirana FFPM 8" }]];
    const day = { readings: [reading("Epistily", [42, 38]), reading("Filazantsara", [42])] };
    const queries = (sunday: object) => dayHymns(sunday as Sunday).map(({ query }) => query);
    expect(queries({ ...day, proposed: [] })).toEqual(["42", "38"]);
    expect(queries({ readings: [], proposed: [...proposed, ...proposed] })).toEqual(["ffpm 8"]);
  });
});
