import { describe, expect, it } from "vitest";
import { fitText } from "./layout";

const frame = { width: 200, height: 100, largest: 20, smallest: 10, leading: 1 };
const measure = (text: string, size: number) => (text.length * size) / 2;

describe("fitText", () => {
  it("keeps the lines of the poem and the largest letters that fit", () => {
    const layout = fitText(["Jehovah no mpiandry ahy", "Tsy hanan-java-mahory"], frame, measure);
    expect(layout).toEqual({
      size: 20,
      lines: ["Jehovah no mpiandry", "ahy", "Tsy", "hanan-java-mahory"],
    });
  });

  it("writes a longer text smaller, and gives up when it cannot be read", () => {
    const sentence = "Fa toy izao no nitiavan’Andriamanitra izao tontolo izao ".trim();
    expect(fitText([sentence, sentence, sentence], frame, measure)?.size).toBeLessThan(20);
    expect(fitText(Array(20).fill(sentence), frame, measure)).toBeNull();
  });
});
