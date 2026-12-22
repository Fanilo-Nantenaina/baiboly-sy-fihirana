import { describe, expect, it } from "vitest";
import type { PlanProgress } from "../../domain/types";
import { nextUnread, paceOf, scopeOf } from "./model";

function plan(...done: boolean[]): PlanProgress {
  return {
    title: "Marka",
    steps: done.map((read, i) => ({ query: `Marka ${i + 1}`, verses: 20, done: read })),
    done: done.filter(Boolean).length,
    current: done.indexOf(false),
    read_today: false,
    finishes: null,
  };
}

describe("plan", () => {
  it("offers the following unread step, then the ones left behind", () => {
    expect(nextUnread(plan(true, false, true, false), 1)?.index).toBe(3);
    expect(nextUnread(plan(false, true, true, false), 3)?.index).toBe(0);
    expect(nextUnread(plan(true, false), 1)).toBeNull();
  });

  it("describes the choice for the core", () => {
    expect(scopeOf("NT", "GEN")).toEqual({ type: "testament", value: "NT" });
    expect(scopeOf("book", "GEN")).toEqual({ type: "book", value: "GEN" });
    expect(paceOf("half", 3)).toEqual({ type: "days", value: 182 });
    expect(paceOf("chapters", 3)).toEqual({ type: "chapters_per_day", value: 3 });
  });
});
