import { describe, expect, it } from "vitest";
import { added, written, type NewTrace, type Trace } from "./journal";

const trace = (detail: string, at = "2026-12-27T08:00:00.000Z"): NewTrace => ({
  at,
  version: "0.8.0",
  code: "storage",
  detail,
});

describe("the journal", () => {
  it("counts a failure that comes back", () => {
    const first = added(added([], trace("a")), trace("b"));
    const again = added(first, trace("a", "2026-12-28T08:00:00.000Z"));
    expect(again.map(({ detail, times }) => [detail, times])).toEqual([
      ["a", 2],
      ["b", 1],
    ]);
    expect(again[0].at).toBe("2026-12-28T08:00:00.000Z");
  });

  it("does not take being offline for a failure", () => {
    expect(added([], { ...trace("no route"), code: "network" })).toEqual([]);
  });

  it("stays small", () => {
    let traces: Trace[] = [];
    for (let n = 0; n < 100; n++) traces = added(traces, trace(`${n} ${"x".repeat(5000)}`));
    expect(traces).toHaveLength(40);
    expect(traces[0].detail).toHaveLength(600);
    expect(traces[0].detail.startsWith("99 ")).toBe(true);
  });

  it("is written so that it can be sent", () => {
    expect(written(added([], trace("disk full")))).toBe(
      "2026-12-27T08:00:00.000Z · 0.8.0 · storage ×1\ndisk full",
    );
  });
});
