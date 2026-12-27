import { describe, expect, it } from "vitest";
import type { Answer } from "../domain/types";
import { commonSize, slideshowsOf } from "./projection";

const hymn = (extra: object) =>
  ({
    type: "hymn",
    value: {
      hymnal_name: "Fihirana FFPM",
      mark: "5",
      stanzas: [
        { n: 1, lines: ["a"], refrain_after: true },
        { n: 2, lines: ["b"], refrain_after: true },
      ],
      refrain: ["r"],
      ...extra,
    },
  }) as unknown as Answer;

const shown = (answer: Answer) =>
  slideshowsOf(answer).flatMap(({ slides }) =>
    slides.map(({ number, lines }) => `${number ?? "R"} ${lines.join()}`),
  );

describe("projection", () => {
  it("sings the refrain where the book puts it", () => {
    expect(shown(hymn({}))).toEqual(["1 a", "R r", "2 b", "R r"]);
    expect(shown(hymn({ refrain_first: true }))).toEqual(["R r", "1 a", "R r", "2 b", "R r"]);
  });

  it("shows one verse at a time under its reference", () => {
    const passages = {
      type: "passages",
      value: [
        {
          book_name: "Jaona",
          label: "Jaona 3:16-17",
          verses: [
            { chapter: 3, n: 16, text: "x" },
            { chapter: 3, n: 17, text: "y" },
          ],
        },
      ],
    } as unknown as Answer;
    expect(slideshowsOf(passages)[0]).toMatchObject({ name: "Jaona", mark: "3:16-17" });
    expect(shown(passages)).toEqual(["16 x", "17 y"]);
  });

  it("shows nothing for a search", () => {
    const empty = { total: 0, hits: [] };
    expect(slideshowsOf({ type: "search", value: { hymns: empty, verses: empty } })).toEqual([]);
  });

  it("keeps one size, unless a single long text would shrink all the others", () => {
    expect(commonSize([60, 52, 58, 56])).toBe(52);
    expect(commonSize([60, 20, 58, 56, 62])).toBe(56);
    expect(commonSize([40])).toBe(40);
  });
});
