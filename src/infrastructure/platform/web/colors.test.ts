import { describe, expect, it } from "vitest";
import { mix } from "./colors";

describe("mix", () => {
  it("follows color-mix in srgb", () => {
    expect(mix([255, 0, 0, 1], 0.25, [0, 0, 255, 1])).toBe("rgba(64, 0, 191, 1)");
  });

  it("fades towards transparency without darkening", () => {
    expect(mix([224, 138, 52, 1], 0.34, [0, 0, 0, 0])).toBe("rgba(224, 138, 52, 0.34)");
  });
});
