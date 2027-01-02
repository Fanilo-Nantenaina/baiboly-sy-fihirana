import { describe, expect, it } from "vitest";
import { steadied } from "./steady";

const FRAME = 1 / 60;
/** Ce que montre l’horloge lissée, image après image, pour une heure lue `read(at)`. */
const shownOver = (seconds: number, read: (at: number) => number) => {
  const steady = steadied();
  return Array.from({ length: Math.round(seconds / FRAME) }, (_, rank) => {
    const at = 100 + rank * FRAME;
    return { at, shown: steady(read(at), at) };
  });
};
const steps = (shown: { shown: number }[]) =>
  shown.slice(1).map((it, rank) => it.shown - shown[rank].shown);

describe("l’heure du son, lissée", () => {
  it("rend telle quelle une heure régulière", () => {
    for (const { at, shown } of shownOver(3, (it) => it - 98)) expect(shown).toBeCloseTo(at - 98);
  });

  it("avance sans à-coup quand le téléphone la dit par blocs d’un dixième de seconde", () => {
    const BLOCK = 0.1;
    const shown = shownOver(6, (at) => Math.floor(at / BLOCK) * BLOCK - 98);
    const settled = steps(shown.slice(60));
    expect(Math.min(...settled)).toBeGreaterThan(FRAME / 2);
    expect(Math.max(...settled)).toBeLessThan(FRAME * 1.5);
  });

  it("ne recule jamais, même quand l’heure lue recule", () => {
    const shown = shownOver(6, (at) => at - 98 + (Math.floor(at * 7) % 2 ? 0.05 : -0.05));
    expect(Math.min(...steps(shown))).toBeGreaterThanOrEqual(0);
  });

  it("rattrape un retard qui s’installe", () => {
    const shown = shownOver(12, (at) => at - 98 - (at > 102 ? 0.2 : 0));
    expect(shown.at(-1)!.shown).toBeCloseTo(shown.at(-1)!.at - 98.2, 2);
  });

  it("suit aussitôt un son qui reprend ailleurs", () => {
    const shown = shownOver(4, (at) => at - 98 - (at > 102 ? 1.5 : 0));
    expect(shown.at(-1)!.shown).toBeCloseTo(shown.at(-1)!.at - 99.5);
  });
});
