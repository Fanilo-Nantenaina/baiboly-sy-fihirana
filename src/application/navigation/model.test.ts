import { describe, expect, it } from "vitest";
import {
  HOME,
  INITIAL,
  isDetour,
  isReading,
  isRoot,
  move,
  opened,
  parentOf,
  stepInSequence,
  tabTarget,
  type Location,
} from "./model";

const chapter: Location = { tab: "bible", book: "JHN", query: "Jaona 3" };

describe("navigation", () => {
  it("climbs from the chapter to the book, then to the list", () => {
    expect(parentOf(chapter)).toEqual({ tab: "bible", book: "JHN" });
    expect(parentOf(parentOf(chapter))).toEqual({ tab: "bible" });
  });

  it("returns from a planned reading to the plan", () => {
    const reading: Location = { tab: "menu", page: "plan", query: "Marka 1" };
    expect(parentOf(reading)).toEqual({ tab: "menu", page: "plan" });
    expect(parentOf(parentOf(reading))).toEqual(HOME);
  });

  it("climbs from a marked verse back to the marks", () => {
    const marks: Location = { tab: "menu", page: "annotations" };
    expect(isRoot(marks)).toBe(false);
    expect(parentOf({ ...marks, query: "Jaona 3:16" })).toEqual(marks);
    expect(parentOf(marks)).toEqual(HOME);
  });

  it("climbs from a hymn to its list, then to all the lists", () => {
    const list: Location = { tab: "menu", page: "collections", collection: 3 };
    expect(parentOf({ ...list, query: "ffpm 1" })).toEqual(list);
    expect(parentOf(list)).toEqual({ tab: "menu", page: "collections" });
  });

  it("climbs from a ceremony back to those of its church", () => {
    const baptism: Location = { tab: "menu", page: "rites", rite: "batisa-zaza" };
    expect(parentOf({ ...baptism, query: "Marka 10" })).toEqual(baptism);
    expect(parentOf(baptism)).toEqual({ tab: "menu", page: "rites" });
    expect(isDetour(baptism)).toBe(false);
    expect(parentOf({ tab: "menu", rite: "fandevenana" })).toEqual(HOME);
  });

  it("leaves a page of the menu for the page it was opened from", () => {
    expect(isDetour({ tab: "menu", page: "settings" })).toBe(true);
    expect(isDetour({ tab: "menu", rite: "fandevenana" })).toBe(true);
    expect(isDetour({ tab: "menu", page: "plan", query: "Marka 1" })).toBe(false);
    expect(isDetour(chapter)).toBe(false);
  });

  it("makes room for the text only where one reads", () => {
    expect(isReading(chapter)).toBe(true);
    expect(isReading({ tab: "menu", rite: "fandevenana" })).toBe(true);
    expect(isReading({ tab: "bible", book: "JHN" })).toBe(false);
  });

  it("opens a tab where it was left", () => {
    expect(opened("bible", { bible: chapter }).current).toEqual(chapter);
    expect(opened("ask", { bible: chapter }).current).toEqual(HOME);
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
