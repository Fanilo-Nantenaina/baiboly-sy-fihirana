import { expect, it } from "vitest";
import { riteGroupsOf } from "./rites";

const rite = (id: string, group: string) => ({ id, title: id, group });

it("keeps the ceremonies under their title, in the order of the book", () => {
  const groups = riteGroupsOf([
    rite("zaza", "Batisa"),
    rite("maty", "Ory"),
    rite("lehibe", "Batisa"),
  ]);
  expect(groups.map(({ title, rites }) => [title, rites.map(({ id }) => id)])).toEqual([
    ["Batisa", ["zaza", "lehibe"]],
    ["Ory", ["maty"]],
  ]);
});
