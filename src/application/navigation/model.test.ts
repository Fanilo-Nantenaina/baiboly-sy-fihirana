import { describe, expect, it } from "vitest";
import { INITIAL, isRoot, move, parentOf, stepInSequence, tabTarget, type Location } from "./model";

const chapter: Location = { tab: "bible", book: "JHN", query: "Jaona 3" };

describe("navigation", () => {
  it("climbs from the chapter to the book, then to the list", () => {
    expect(parentOf(chapter)).toEqual({ tab: "bible", book: "JHN" });
    expect(parentOf(parentOf(chapter))).toEqual({ tab: "bible" });
  });

  it("returns from a planned reading to the plan", () => {
    const reading: Location = { tab: "bible", plan: true, query: "Marka 1" };
    expect(parentOf(reading)).toEqual({ tab: "bible", plan: true });
    expect(parentOf(parentOf(reading))).toEqual({ tab: "bible" });
  });

  it("climbs from a marked verse back to the marks", () => {
    const marks: Location = { tab: "ask", annotations: true };
    expect(isRoot(marks)).toBe(false);
    expect(parentOf({ ...marks, query: "Jaona 3:16" })).toEqual(marks);
    expect(parentOf(marks)).toEqual({ tab: "ask" });
  });

  it("leaves a service for the day it belongs to", () => {
    const service: Location = { tab: "sunday", service: "2027-01-10" };
    expect(isRoot(service)).toBe(false);
    expect(parentOf({ ...service, query: "Jaona 1" })).toEqual(service);
    expect(parentOf(service)).toEqual({ tab: "sunday" });
  });

  it("resumes a tab where it was left, then returns to its root", () => {
    const reading = move(INITIAL, chapter);
    const elsewhere = move(reading, { tab: "sunday" });
    expect(tabTarget(elsewhere, "bible")).toEqual(chapter);
    expect(tabTarget(reading, "bible")).toEqual({ tab: "bible" });
  });

  it("walks through a sequence and stops at its ends", () => {
    const entries = ["ffpm 1", "ffpm 9"].map((query) => ({ query, label: query }));
    const first: Location = { tab: "ask", query: "ffpm 1", sequence: { entries, position: 0 } };
    const second = stepInSequence(first, 1);
    expect(second?.query).toBe("ffpm 9");
    expect(second && stepInSequence(second, 1)).toBeNull();
    expect(stepInSequence(first, -1)).toBeNull();
  });
});
