import { expect, it } from "vitest";
import { isLater, noteLines, titled } from "./release";

it("lists what is new without the marks of the release page", () => {
  expect(noteLines("- Menio vaovao\r\n* Litorjia FJKM\n\nMisaotra", "mg")).toEqual([
    "Menio vaovao",
    "Litorjia FJKM",
    "Misaotra",
  ]);
});

it("reads the notes of a release in the language of the reader", () => {
  const notes = "- Menio vaovao\n\nFrançais\n\n- Nouveau menu\n\nEnglish\n\n- New menu\n";
  expect((["mg", "fr", "en"] as const).map((language) => noteLines(notes, language))).toEqual([
    ["Menio vaovao"],
    ["Nouveau menu"],
    ["New menu"],
  ]);
  expect(noteLines("- Menio vaovao", "fr")).toEqual(["Menio vaovao"]);
  expect(noteLines("", "fr")).toEqual([]);
});

it("tells a later version from a former one", () => {
  expect(isLater("0.10.0", "0.9.2")).toBe(true);
  expect(isLater("0.6.0", "0.6.0")).toBe(false);
  expect(isLater("0.6.0", "0.6.1")).toBe(false);
});

it("tells the name of a novelty from what changes", () => {
  expect(titled("Litorjia\u00a0: voamarika ny fizarana")).toEqual({
    title: "Litorjia",
    text: "Voamarika ny fizarana",
  });
  expect(titled("Hymns: a new index")).toEqual({ title: "Hymns", text: "A new index" });
  expect(titled("Litorjia FJKM")).toEqual({ text: "Litorjia FJKM" });
});
