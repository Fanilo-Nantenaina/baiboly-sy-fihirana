import { describe, expect, it } from "vitest";
import { kindOf } from "./entryKind";

describe("kindOf", () => {
  it("tells hymns, prayers and passages apart", () => {
    const kinds = ["ffpm 452", "vh 123b", "fjkm nanatri-maso", "Jaona 3:16", "Asa 1"].map((query) =>
      kindOf({ query, label: query }),
    );
    expect(kinds).toEqual(["hymn", "hymn", "prayer", "passage", "passage"]);
  });
});
