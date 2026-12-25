import { expect, it } from "vitest";
import { verseLocation } from "./verse";

it("opens the chapter on the verse", () => {
  const entry = { query: "I Jaona 4:7-8", label: "I Jaona 4:7-8" };
  expect(verseLocation(entry)).toEqual({ tab: "ask", query: "I Jaona 4", focus: 7 });
});
