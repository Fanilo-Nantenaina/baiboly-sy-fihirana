import { describe, expect, it } from "vitest";
import { hymnChip, hymnRefOf, isIn } from "./hymnEntry";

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

  it("names the hymnal only when it is not the main one", () => {
    const entry = (query: string, label: string) => hymnChip({ query, label }, "ffpm");
    expect(entry("ffpm 452", "Fihirana FFPM 452")).toBe("452");
    expect(entry("ff 12", "Fihirana Fanampiny 12")).toBe("Fanampiny 12");
    expect(entry("452", "Hira 452")).toBe("452");
  });
});
