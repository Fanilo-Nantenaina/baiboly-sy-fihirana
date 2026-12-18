import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS, merge, restore } from "./model";

describe("settings", () => {
  it("migrates the first settings shape", () => {
    const restored = restore({ fontScale: 1.4, theme: "dark", series: null });
    expect(restored.text.scale).toBe(1.4);
    expect(restored.appearance.mode).toBe("dark");
    expect(restored.appearance.palette).toBe("lova");
  });

  it("merges nested sections without losing siblings", () => {
    const next = merge(DEFAULT_SETTINGS, { text: { family: "sans" } });
    expect(next.text).toEqual({ ...DEFAULT_SETTINGS.text, family: "sans" });
  });

  it("falls back to defaults on garbage", () => {
    expect(restore("oops")).toEqual(DEFAULT_SETTINGS);
  });
});
