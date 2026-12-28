import { describe, expect, it } from "vitest";
import { version } from "../../../package.json";
import { isLater, titled } from "../../domain/release";
import { VERSIONS } from "./notes";

describe("the release notes", () => {
  it("stop at the version of the app", () => {
    expect(isLater(VERSIONS[0].version, version)).toBe(false);
    expect(VERSIONS.every(({ notes }) => notes.length > 0)).toBe(true);
  });

  it("go from the latest to the oldest", () => {
    VERSIONS.slice(1).forEach((older, rank) =>
      expect(isLater(VERSIONS[rank].version, older.version)).toBe(true),
    );
  });

  it("give each novelty a name", () => {
    const unnamed = VERSIONS.flatMap(({ notes }) => notes).filter((note) => !titled(note).title);
    expect(unnamed).toEqual([]);
  });
});
