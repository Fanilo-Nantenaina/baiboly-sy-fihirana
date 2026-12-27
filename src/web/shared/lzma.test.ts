import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";
import { unlzma } from "./lzma";

interface Lzma {
  compress(bytes: Uint8Array, level: number): number[];
}
const lzma = createRequire(import.meta.url)("lzma") as Lzma;

const roundTrip = (bytes: Uint8Array) =>
  unlzma(Uint8Array.from(lzma.compress(bytes, 9), (byte) => byte & 0xff));

describe("unlzma", () => {
  it("gives back what was compressed", () => {
    const words = "Tamin’ny voalohany ny Teny, ary ny Teny tao amin’Andriamanitra. ";
    const text = new TextEncoder().encode(words.repeat(40) + "ary ny Teny dia Andriamanitra");
    expect(roundTrip(text)).toEqual(new Uint8Array(text));
  });

  it("handles binary data, near and far repeats", () => {
    let seed = 7;
    const noise = Uint8Array.from({ length: 90_000 }, () => {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      return seed >> 16;
    });
    const bytes = new Uint8Array(300_000);
    bytes.set(noise);
    bytes.set(noise.subarray(0, 60_000), 200_000);
    for (let i = 100_000; i < 140_000; i++) bytes[i] = i >> 3;
    expect(roundTrip(bytes)).toEqual(bytes);
  });
});
