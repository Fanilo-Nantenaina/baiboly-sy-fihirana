import { describe, expect, it } from "vitest";
import { hymnRefOf } from "./hymnEntry";

const ref = (query: string) => hymnRefOf({ query, label: query });

describe("hymn entries", () => {
  it("tells hymns from Bible passages", () => {
    expect(ref("ffpm 452")).toEqual({ hymnal: "ffpm", number: 452 });
    expect(ref("Jaona 3")).toBeNull();
    expect(ref("1 Jaona 3")).toBeNull();
    expect(ref("Jaona 3:16-21")).toBeNull();
  });
});
