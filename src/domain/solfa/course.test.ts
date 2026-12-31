import { describe, expect, it } from "vitest";
import { courseOf } from "./course";
import { endOf, perform } from "./performance";
import type { Tune } from "./score";
import { bound, fading, flowing, slowed, sustained, swelling } from "./shaping";

const bar = (notes: string[]) => ({ beats: " :|:", lines: [notes] });
/** Une strophe de deux mesures, puis un refrain de deux : la transition est la dernière. */
const tune: Tune = {
  key: "C",
  time: "4/4",
  mood: "",
  verses: { 2: [], 3: [] },
  groups: [
    { rows: "S", bars: [bar(["d", "r", "m", "f"]), bar(["s", "-", "-", "-"])] },
    { rows: "S", bars: [bar(["l", "-", "-", "-"]), bar(["s", "f", "m", "d"])] },
  ],
  frame: { again: [[8, 16]], transition: [[12, 16]] },
};
const beatsOf = (legs: ReturnType<typeof courseOf>) =>
  legs.map(({ steps }) => [steps[0].beat, steps[steps.length - 1].beat]);

describe("une lecture comme à l’église", () => {
  const legs = courseOf(tune, [undefined, undefined, undefined]);

  it("joue la reprise, relie les deux dernières strophes, et finit sur sa dernière phrase, une seule fois", () => {
    expect(beatsOf(legs)).toEqual([
      [8, 15],
      [0, 15],
      [0, 15],
      [12, 15],
      [0, 15],
      [12, 15],
    ]);
    expect(legs.map(({ turn }) => turn)).toEqual([0, 0, 1, 1, 2, 2]);
    expect(legs.map(({ sung }) => sung)).toEqual([false, true, true, false, true, false]);
  });

  it("finit sur le passage que la partition désigne", () => {
    const own = courseOf({ ...tune, frame: { ...tune.frame, closing: [[14, 16]] } }, [undefined]);
    expect(beatsOf(own).slice(-1)).toEqual([[14, 15]]);
  });

  it("prend la transition plus tôt quand elle passerait trop vite, sans allonger la fin", () => {
    const frame = { transition: [[12, 16]], fuller: [[8, 16]] } satisfies Tune["frame"];
    const transitions = (mood: string) =>
      beatsOf(courseOf({ ...tune, mood, frame }, [undefined, undefined])).filter(
        ([from]) => from > 0,
      );
    expect(transitions("P=84")).toEqual([
      [8, 15],
      [12, 15],
    ]);
    expect(transitions("P=28")).toEqual([
      [12, 15],
      [12, 15],
    ]);
  });

  it("laisse la fin de l’air annoncer le chant quand la reprise le ferait attendre", () => {
    const openings = (mood: string, frame = tune.frame) =>
      beatsOf(courseOf({ ...tune, mood, frame }, [undefined]))[0];
    expect(openings("P=84")).toEqual([8, 15]);
    expect(openings("P=28")).toEqual([12, 15]);
    expect(openings("P=40", { again: [[4, 16]], transition: [[5, 16]] })).toEqual([4, 15]);
  });

  it("prend à sa dernière phrase ce qui se joue sans paroles, quand son allure le ferait traîner", () => {
    const frame = { again: [[4, 16]], transition: [[8, 16]], starts: [12] } satisfies Tune["frame"];
    const played = (mood: string) =>
      beatsOf(courseOf({ ...tune, mood, frame }, [undefined, undefined])).filter(
        ([from]) => from > 0,
      );
    expect(played("P=84")).toEqual([
      [4, 15],
      [8, 15],
      [8, 15],
    ]);
    expect(played("P=28")).toEqual([
      [12, 15],
      [12, 15],
      [12, 15],
    ]);
  });

  it("chante la fin d’un vers comme le chœur l’orne, si on le demande", () => {
    const [verse, refrain] = tune.groups;
    const ending = { from: 2, lines: { S: ["-.m", "s.m"] } };
    const called = {
      ...tune,
      groups: [{ ...verse, bars: [verse.bars[0], { ...verse.bars[1], ending }] }, refrain],
    };
    const added = (isAdorned: boolean) =>
      courseOf(called, [undefined, undefined], [], isAdorned).map(
        ({ notes }) => notes.filter((note) => note.added).length,
      );
    expect(added(false)).toEqual([0, 0, 0, 0, 0]);
    expect(added(true)).toEqual([0, 2, 0, 2, 0]);
  });

  it("joue la reprise à l’allure du chant, qui se retient d’un vingtième au plus", () => {
    const paces = legs.flatMap(({ steps }) => steps.map(({ length }) => length));
    expect(Math.min(...paces)).toBeGreaterThanOrEqual(1);
    expect(Math.max(...paces)).toBeLessThanOrEqual(1.05 + 1e-9);
    expect(legs[3].steps[0].length).toBeCloseTo(1.05);
    expect(legs[4].steps[0].length).toBeCloseTo(1);
  });

  it("respire avant chaque strophe, et ne se tait jamais avant la musique", () => {
    const second = 84 / 60;
    legs.slice(0, -1).forEach((leg, rank) => {
      const pause = (leg.length - endOf(leg)) / second;
      expect(leg.breath).toBe(0);
      if (!legs[rank + 1].sung) return expect(pause).toBeCloseTo(0);
      expect(pause).toBeGreaterThan(0.24);
      expect(pause).toBeLessThan(0.5);
      const levels = leg.notes[leg.notes.length - 1].levels!;
      expect(levels[Math.floor(levels.length / 3)]).toBeGreaterThan(0.8);
      expect(levels[levels.length - 1]).toBeLessThan(0.002);
    });
  });

  it("s’adoucit, se conclut, puis s’éloigne jusqu’à ne plus s’entendre", () => {
    const final = legs[legs.length - 1];
    const levels = final.notes.map((note) => note.levels!);
    levels.slice(1).forEach(([begun], rank) => expect(begun).toBeLessThan(levels[rank][0]));
    const [lastNote] = final.notes.slice(-1);
    expect(lastNote.levels![0]).toBeGreaterThan(0.3);
    expect(lastNote.levels![lastNote.levels!.length - 1]).toBeLessThan(0.002);
  });

  it("donne à la dernière strophe plus d’ampleur qu’aux autres", () => {
    const peaks = legs
      .filter(({ sung }) => sung)
      .map(({ notes }) => Math.max(...notes.map(({ levels }) => levels?.[0] ?? 1)));
    expect(peaks.slice(0, -1)).toEqual([1, 1]);
    expect(peaks[2]).toBeGreaterThan(1.2);
  });

  it("garde l’« Amena » pour la toute fin", () => {
    const own = courseOf({ ...tune, frame: { transition: [[8, 12]], amen: 4 } }, [
      undefined,
      undefined,
    ]);
    expect(beatsOf(own)).toEqual([
      [0, 11],
      [8, 11],
      [0, 11],
      [8, 15],
    ]);
  });

  it("place la transition avant le dernier renvoi quand les strophes ne font qu’un tour", () => {
    const own = courseOf({ ...tune, frame: { transition: [[4, 8]] } }, [
      [
        [0, 16],
        [0, 8],
      ],
    ]);
    expect(beatsOf(own)).toEqual([
      [0, 15],
      [4, 7],
      [0, 7],
      [4, 7],
    ]);
  });

  it("entoure aussi un chant d’une seule strophe", () => {
    const own = courseOf({ ...tune, frame: { again: [[8, 16]] } }, [undefined]);
    expect(beatsOf(own)).toEqual([
      [8, 15],
      [0, 15],
      [8, 15],
    ]);
  });

  it("tient le dernier accord d’un air sans reprise, et laisse les autres tels quels", () => {
    const [alone] = courseOf({ ...tune, frame: {} }, [undefined]);
    expect(alone.length).toBeGreaterThan(16 + 6);
    expect(alone.notes[0].levels![0]).toBe(1);
    const plain = courseOf({ ...tune, frame: undefined }, [undefined, undefined]);
    expect(plain.map(({ length }) => length)).toEqual([16, 16]);
    expect(plain.flatMap(({ notes }) => notes).every(({ levels }) => !levels)).toBe(true);
  });
});

describe("la façon de jouer un passage", () => {
  const refrain = perform(tune, [[8, 16]]);

  it("garde une fin de phrase ordinaire", () => {
    expect(flowing(refrain, 4)).toEqual(refrain);
    expect(flowing(refrain, 3)).toEqual(refrain);
  });

  it("raccourcit une attente de mesures entières, et garde le compte des autres temps", () => {
    const quick = flowing(refrain, 2);
    expect(quick.length).toBe(6);
    expect(quick.notes.map(({ start }) => start)).toEqual([0, 2, 3, 4, 5]);
    expect(quick.steps.map(({ beat }) => beat)).toEqual([8, 9, 12, 13, 14, 15]);
  });

  it("retient l’allure sans changer les hauteurs", () => {
    const slow = slowed(refrain, 0.5);
    expect([slow.length, slow.steps[2].at, slow.notes[0].length]).toEqual([12, 3, 6]);
    expect(slow.notes.map(({ height }) => height)).toEqual(
      refrain.notes.map(({ height }) => height),
    );
  });

  it("s’amplifie jusqu’au sommet, puis s’y tient", () => {
    const levels = swelling(refrain).notes.map((note) => note.levels!);
    expect(levels[0][0]).toBe(1);
    expect(levels[1][0]).toBeGreaterThan(levels[0][0]);
    expect(levels[3]).toEqual(levels[4]);
  });

  it("s’éloigne après la conclusion", () => {
    const [held] = fading(refrain, 0, 0).notes;
    expect(held.levels).toHaveLength(5);
    expect(held.levels![0]).toBeCloseTo(0.4, 1);
  });

  it("comble le silence de tout le chœur", () => {
    const rests = perform({
      ...tune,
      groups: [{ rows: "S", bars: [bar(["d", "", "r", "m"])] }],
    });
    expect(sustained(rests).notes.map(({ length }) => length)).toEqual([2, 1, 1]);
    const [first, ...others] = rests.notes;
    const breathed = { ...rests, notes: [{ ...first, settled: true }, ...others] };
    expect(sustained(breathed).notes.map(({ length }) => length)).toEqual([1, 1, 1]);
  });

  it("lie les notes, sauf celles qui se répètent", () => {
    const line = perform({
      ...tune,
      groups: [{ rows: "S", bars: [bar(["d", "r", "r", "m"])] }],
    });
    expect(bound(line).notes.map((note) => !!note.bound)).toEqual([true, false, true, false]);
  });
});
