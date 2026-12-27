import { expect, it } from "vitest";
import { proposalMark, proposalName, stanzasOf } from "./proposedHymn";

const proposed = [{ number: 473 }, { number: 501, stanzas: [4, 5] }];

it("names a hymn and the stanzas to sing", () => {
  expect(proposed.map(proposalMark)).toEqual(["473", "501:4, 5"]);
  expect(proposed.map(proposalName)).toEqual(["Hira 473", "Hira 501, andininy 4, 5"]);
});

it("sings the whole hymn unless the book names stanzas", () => {
  expect(stanzasOf(proposed, "501")).toEqual([4, 5]);
  expect(stanzasOf(proposed, "473")).toBeUndefined();
  expect(stanzasOf(proposed, "ffpm 12")).toBeUndefined();
});
