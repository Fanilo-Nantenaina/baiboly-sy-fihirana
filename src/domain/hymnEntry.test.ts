import { describe, expect, it } from "vitest";
import { hymnRefOf, isIn } from "./hymnEntry";

const ref = (query: string) => hymnRefOf({ query, label: query });

describe("hymn entries", () => {
  it("tells hymns from Bible passages", () => {
    expect(ref("ffpm 452")).toEqual({ hymnal: "ffpm", mark: "452" });
    expect(ref("vh 123b")).toEqual({ hymnal: "vh", mark: "123b" });
    expect(ref("Jaona 3")).toBeNull();
    expect(ref("1 Jaona 3")).toBeNull();
    expect(ref("Jaona 3:16-21")).toBeNull();
  });

  it("only hides the hymns of another church", () => {
    const entry = (query: string) => ({ query, label: query });
    expect(isIn(["ffpm"], entry("ffpm 1"))).toBe(true);
    expect(isIn(["ffpm"], entry("vh 1"))).toBe(false);
    expect(isIn(["ffpm"], entry("Jaona 3"))).toBe(true);
  });
});
