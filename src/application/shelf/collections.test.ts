import { describe, expect, it } from "vitest";
import { append, removeAt, shift } from "./collections";

const entry = (query: string) => ({ query, label: query });
const list = { id: 1, name: "Alahady", entries: ["a", "b", "c"].map(entry) };
const queries = ({ entries }: typeof list) => entries.map((e) => e.query).join("");

describe("collections", () => {
  it("never adds the same entry twice", () => {
    expect(queries(append(list, entry("d")))).toBe("abcd");
    expect(append(list, entry("b"))).toBe(list);
  });

  it("reorders within bounds and removes", () => {
    expect(queries(shift(list, 2, -1))).toBe("acb");
    expect(shift(list, 0, -1)).toBe(list);
    expect(queries(removeAt(list, 1))).toBe("ac");
  });
});
