import { describe, expect, it } from "vitest";
import { frequencyOf, heightOf, toneName, toneOf } from "./pitch";
import { readPulse, tokensOf } from "./pulse";

const said = (pulse: string) =>
  readPulse(pulse).map(({ sound, length }) => {
    const text = typeof sound === "string" ? sound : `${sound.name}${sound.octave || ""}`;
    return `${text} ${Number(length.toFixed(2))}`;
  });

describe("a beat of tonic sol-fa", () => {
  it.each([
    ["d", ["d 1"]],
    ["s,", ["s-1 1"]],
    ["d'.t", ["d1 0.5", "t 0.5"]],
    ["s,.l,", ["s-1 0.5", "l-1 0.5"]],
    ["d.,r", ["d 0.5", "hold 0.25", "r 0.25"]],
    ["s,.,s,", ["s-1 0.5", "hold 0.25", "s-1 0.25"]],
    ["s,l.s,f", ["s 0.25", "l 0.25", "s 0.25", "f 0.25"]],
    ["-.m", ["hold 0.5", "m 0.5"]],
    ["-.", ["hold 0.5", "rest 0.5"]],
    [".d", ["rest 0.5", "d 0.5"]],
    ["", ["rest 1"]],
    ["<t,dr>", ["t-1 0.33", "d 0.33", "r 0.33"]],
    ["t,m,.,m,", ["t-1 0.25", "m-1 0.25", "hold 0.25", "m-1 0.25"]],
    ["t2.d,", ["t-2 0.5", "d-1 0.5"]],
    ["(s)d", ["d 1"]],
    ["(l,)r.m", ["r 0.5", "m 0.5"]],
    ["(d')", ["rest 1"]],
  ])("reads %s", (pulse, expected) => {
    expect(said(pulse)).toEqual(expected);
  });

  it("keeps the slurs for the eye", () => {
    expect(tokensOf("<l.s>").every(({ tied }) => tied)).toBe(true);
  });

  it("shows the former name of a note at a key change", () => {
    expect(tokensOf("(s,)d")[0]).toEqual({ kind: "aside", text: "s,", tied: false });
  });
});

describe("pitches", () => {
  it("place every key and accidental", () => {
    expect(heightOf("fi", 0)).toBe(6);
    expect(heightOf("ta", -1)).toBe(-2);
    expect(toneOf("Bb")).toBe(10);
    expect(toneName(toneOf("Eb") - 5)).toBe("B♭");
    expect(frequencyOf(toneOf("A"), 0)).toBeCloseTo(440);
  });
});
