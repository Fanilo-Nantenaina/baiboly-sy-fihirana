import { expect, it } from "vitest";
import { isLater, noteLines, progressOf, titled } from "./release";

it("lists what is new without the marks of the release page", () => {
  expect(noteLines("- Menio vaovao\r\n* Litorjia FJKM\n\nMisaotra")).toEqual([
    "Menio vaovao",
    "Litorjia FJKM",
    "Misaotra",
  ]);
});

it("tells a later version from a former one", () => {
  expect(isLater("0.10.0", "0.9.2")).toBe(true);
  expect(isLater("0.6.0", "0.6.0")).toBe(false);
  expect(isLater("0.6.0", "0.6.1")).toBe(false);
});

it("tells the name of a novelty from what changes", () => {
  expect(titled("Litorjia\u00a0: voamarika ny fizarana")).toEqual({
    title: "Litorjia",
    text: "voamarika ny fizarana",
  });
  expect(titled("Litorjia FJKM")).toEqual({ text: "Litorjia FJKM" });
});

it("shows how much has arrived", () => {
  const release = { version: "1.0.0", notes: "", size: 49_494_436, received: 12_100_000 };
  expect(progressOf({ ...release, ready: false })).toBe("12 / 49 Mo");
});
