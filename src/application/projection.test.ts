import { describe, expect, it } from "vitest";
import type { Answer, Profile } from "../domain/types";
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
  slideshowsOf(answer, "Fiverenana").flatMap(({ slides }) =>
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
    expect(slideshowsOf(passages, "Fiverenana")[0]).toMatchObject({
      name: "Jaona",
      mark: "3:16-17",
    });
    expect(shown(passages)).toEqual(["16 x", "17 y"]);
  });

  it("shares a long prayer and names who speaks", () => {
    const step = (voice: string, count: number) => ({
      voice,
      lines: Array.from({ length: count }, (_, at) => String(at)),
    });
    const prayer = {
      type: "prayer",
      value: {
        church: "flm",
        title: "Fankalazana",
        steps: [step("rubric", 1), step("pastor", 1), step("prayer", 8)],
      },
    } as unknown as Answer;
    const profiles = [{ id: "flm", liturgy: { pastor: "Pastora" } }] as unknown as Profile[];
    expect(slideshowsOf(prayer, "Fiverenana", profiles)[0].slides).toEqual([
      { label: "Pastora", lines: ["0"] },
      { label: undefined, lines: ["0", "1", "2", "3"] },
      { label: undefined, lines: ["4", "5", "6", "7"] },
    ]);
  });

  it("shows nothing for a search", () => {
    const empty = { total: 0, hits: [] };
    expect(
      slideshowsOf(
        { type: "search", value: { hymns: empty, prayers: empty, verses: empty } },
        "Fiverenana",
      ),
    ).toEqual([]);
  });

  it("keeps one size, unless a single long text would shrink all the others", () => {
    expect(commonSize([60, 52, 58, 56])).toBe(52);
    expect(commonSize([60, 20, 58, 56, 62])).toBe(56);
    expect(commonSize([40])).toBe(40);
  });
});
