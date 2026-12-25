import { expect, it } from "vitest";
import { isSaid, saidSections, skippedNumbers } from "./liturgy";
import type { LiturgySection } from "./types";

const sections: LiturgySection[] = [
  { title: "14. FILAZAN-DRAHARAHA", steps: [] },
  { title: "15. FANASAN’NY TOMPO", steps: [], occasion: "communion" },
  { title: "VAVAKA FISAORANA", steps: [], occasion: "communion" },
  { title: "16. HIRA FISAORANA", steps: [], occasion: "communion" },
  { title: "21. TSODRANO", steps: [], occasion: "no_communion" },
];

it("keeps only the parts said in the chosen service", () => {
  const said = sections.filter((section) => isSaid(section, "no_communion"));
  expect(said.map(({ title }) => title)).toEqual(["14. FILAZAN-DRAHARAHA", "21. TSODRANO"]);
  expect(skippedNumbers(sections, "no_communion")).toEqual(["15", "16"]);
  expect(skippedNumbers(sections, "communion")).toEqual(["21", "21"]);
  expect(skippedNumbers(sections.slice(0, 1), "communion")).toBeNull();
});

it("waits for the occasion before showing anything", () => {
  expect(saidSections(sections, null)).toEqual([]);
  expect(saidSections(sections, "communion")).toHaveLength(4);
  expect(saidSections(sections.slice(0, 1), null)).toHaveLength(1);
});
