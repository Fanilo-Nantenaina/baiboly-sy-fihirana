import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS, defaultsFor, merge, restore, TEXT_LIMITS } from "./model";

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

  it("starts a phone with the smallest text, and nothing else", () => {
    expect(defaultsFor(true).text.scale).toBe(TEXT_LIMITS.scale.min);
    expect(defaultsFor(false).text.scale).toBe(1);
  });

  it("keeps a size that was chosen, not the one that was only written down", () => {
    const phone = defaultsFor(true);
    const stored = (version: number, scale: number) =>
      restore({ ...DEFAULT_SETTINGS, version, profile: "fjkm", text: { scale } }, phone);
    expect(stored(2, 1).text.scale).toBe(TEXT_LIMITS.scale.min);
    expect(stored(2, 1).profile).toBe("fjkm");
    expect(stored(2, 1.4).text.scale).toBe(1.4);
    expect(stored(3, 1).text.scale).toBe(1);
    expect(stored(2, 1).version).toBe(3);
  });

  it("falls back to defaults on garbage", () => {
    expect(restore("oops")).toEqual(DEFAULT_SETTINGS);
  });
});
