import { afterEach, describe, expect, it, vi } from "vitest";
import { isList, isRecord } from "../domain/shape";
import { readStored, writeIfPossible, writeStored } from "./storage";

const full = {
  getItem: () => "{coupé",
  setItem: () => {
    throw new DOMException("plein", "QuotaExceededError");
  },
};

describe("storage", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("says that what the reader chose was not kept", () => {
    vi.stubGlobal("localStorage", full);
    expect(() => writeStored("baiboly.worship", {})).toThrow(
      expect.objectContaining({ code: "storage" }),
    );
  });

  it("does without comforts, and without what cannot be read", () => {
    vi.stubGlobal("localStorage", full);
    vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(() => writeIfPossible("baiboly.scroll", [])).not.toThrow();
    expect(readStored("baiboly.scroll", isList)).toBeNull();
  });

  it("leaves aside what another version wrote differently", () => {
    vi.stubGlobal("localStorage", { getItem: () => '{"ask":120}' });
    expect(readStored("baiboly.scroll", isList)).toBeNull();
    expect(readStored("baiboly.scroll", isRecord)).toEqual({ ask: 120 });
  });
});
