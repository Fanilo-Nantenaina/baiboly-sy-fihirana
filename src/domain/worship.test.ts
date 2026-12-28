import { describe, expect, it } from "vitest";
import type { HymnTheme, NamedReading } from "./types";
import { fill, hymnSlots, ordered, plainOrder, readingsOf, themesAt } from "./worship";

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
    const titles = { hymns: "Hira", readings: "Vakiteny" };
    expect(hymnSlots(plainOrder(day, {}, titles))).toEqual(["0.0"]);
    const chosen = plainOrder(day, { "0.0": "1", "0.2": "3" }, titles);
    expect(hymnSlots(chosen)).toHaveLength(4);
    expect(readingsOf(chosen[1].slots![0], day)).toEqual(day);
  });

  it("offers the themes of a place in its own order, without the empty ones", () => {
    const theme = (id: string, count = 1): HymnTheme => ({
      id,
      title: id,
      entries: Array.from({ length: count }, () => ({ query: "ffpm 328", label: "Hira 328" })),
    });
    const all = [theme("word", 0), theme("season"), theme("parting"), theme("praise")];
    const at = (themes?: string[]) => themesAt({ at: 0, themes }, all).map(({ id }) => id);
    expect(at(["parting", "word", "season", "unknown"])).toEqual(["parting", "season"]);
    expect(at()).toEqual([]);
  });
});
