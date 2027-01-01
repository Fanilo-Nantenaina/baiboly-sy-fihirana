import { expect, it } from "vitest";
import { riteGroupsOf } from "./rites";

it("keeps the ceremonies under their title, in the order of the book", () => {
  const rite = (id: string, group?: string) => ({ id, title: id, group });
  const groups = riteGroupsOf([rite("zaza", "Batisa"), rite("fandevenana"), rite("maty", "Ory")]);
  expect(groups.map(({ title, rites }) => [title, rites.map(({ id }) => id)])).toEqual([
    ["Batisa", ["zaza"]],
    ["Ory", ["maty"]],
  ]);
});
