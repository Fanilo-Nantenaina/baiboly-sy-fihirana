import { expect, it } from "vitest";
import { loneRitesOf, riteGroupsOf } from "./rites";

const rite = (id: string, group?: string) => ({ id, title: id, group });

it("names one by one only the orders that stand outside a group", () => {
  const alone = loneRitesOf([rite("zaza", "Batisa"), rite("fandevenana"), rite("maty", "Ory")]);
  expect(alone.map(({ id }) => id)).toEqual(["fandevenana"]);
});

it("keeps the ceremonies under their title, in the order of the book", () => {
  const groups = riteGroupsOf([rite("zaza", "Batisa"), rite("fandevenana"), rite("maty", "Ory")]);
  expect(groups.map(({ title, rites }) => [title, rites.map(({ id }) => id)])).toEqual([
    ["Batisa", ["zaza"]],
    ["Ory", ["maty"]],
  ]);
});
