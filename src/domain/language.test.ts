import { expect, it } from "vitest";
import { languageOf } from "./language";

it("speaks Malagasy unless a known language was kept", () => {
  expect(["fr", "en", "mg", "de", null, 3].map(languageOf)).toEqual([
    "fr",
    "en",
    "mg",
    "mg",
    "mg",
    "mg",
  ]);
});
