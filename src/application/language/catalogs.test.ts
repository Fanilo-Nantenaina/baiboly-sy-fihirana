import { describe, expect, it } from "vitest";
import { version } from "../../../package.json";
import { LANGUAGES } from "../../domain/language";
import { isLater, titled } from "../../domain/release";
import { CATALOGS, type Words } from "./catalogs";
import { planOutline } from "./plan";
import { cycleName, yearName } from "./lectionary";

const { mg, fr, en } = CATALOGS;

/** Un texte de chaque sorte, dans chaque langue. */
const inEach = (say: (words: Words) => unknown) => LANGUAGES.map(({ id }) => say(CATALOGS[id]));

/** La forme d’un catalogue : ses clés et la longueur de ses listes. */
function shape(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(shape);
  if (typeof value !== "object" || value === null) return typeof value;
  return Object.fromEntries(Object.entries(value).map(([key, part]) => [key, shape(part)]));
}

describe("the languages of the interface", () => {
  it("all say the same things", () => {
    expect(shape(fr)).toEqual(shape(mg));
    expect(shape(en)).toEqual(shape(mg));
  });

  it("write a date their own way", () => {
    const date = { year: 2027, month: 8, day: 1 };
    expect(inEach(({ dates }) => dates.day(date))).toEqual([
      "Alahady 1 Aogositra 2027",
      "Dimanche 1er août 2027",
      "Sunday 1 August 2027",
    ]);
    expect(inEach(({ dates }) => dates.month(date))).toEqual([
      "Aogositra 2027",
      "Août 2027",
      "August 2027",
    ]);
  });

  it("write a size and a share their own way", () => {
    expect(inEach(({ units }) => [units.size(1_640_000), units.percent(0.456)])).toEqual([
      ["1,6\u00a0Mo", "46\u00a0%"],
      ["1,6\u00a0Mo", "46\u00a0%"],
      ["1.6\u00a0MB", "46%"],
    ]);
    expect(inEach(({ units }) => units.ratio(1.6))).toEqual(["1,60", "1,60", "1.60"]);
    expect(mg.units.progress(12_100_000, 49_494_436)).toBe("12 / 49\u00a0Mo");
  });

  it("name the series that share the same readings", () => {
    const named = ({ sunday }: Words) => [[2], [1, 2], [1, 2, 3]].map(sunday.series);
    expect(inEach(named)).toEqual([
      ["Andiany II", "Andiany I sy II", "Andiany I, II ary III"],
      ["Série II", "Séries I et II", "Séries I, II et III"],
      ["Series II", "Series I and II", "Series I, II and III"],
    ]);
    expect(cycleName({ letter: "B" }, fr.sunday)).toBe("Année B");
    expect(yearName({ liturgical_year: 2026, cycle: { series: 3 } }, mg.sunday)).toBe(
      "2026-2027 · Andiany III",
    );
    expect(yearName({ liturgical_year: 2026, cycle: null }, fr.sunday)).toBe("2026-2027");
  });

  it("count without a plural too many", () => {
    expect([0, 1, 2].map(fr.bible.verses)).toEqual(["0 verset", "1 verset", "2 versets"]);
    expect([0, 1, 2].map(en.bible.verses)).toEqual(["0 verses", "1 verse", "2 verses"]);
    expect(inEach(({ hymns }) => hymns.named(501, "4, 5"))).toEqual([
      "Hira 501, andininy 4, 5",
      "Cantique 501, strophes 4, 5",
      "Hymn 501, stanzas 4, 5",
    ]);
  });

  it("translate the title a plan was kept under, but not the name of a book", () => {
    const plan = { steps: [], done: 0, current: null, read_today: false, finishes: null };
    const whole = { ...plan, title: "Baiboly manontolo" };
    expect(planOutline(whole, fr.plan)).toBe("Toute la Bible · 0 / 0");
    expect(planOutline({ ...plan, title: "Salamo" }, en.plan)).toBe("Salamo · 0 / 0");
    expect(planOutline(null, en.plan)).toBe("Read the Bible little by little");
  });
});

describe.each(LANGUAGES)("the release notes in $name", ({ id }) => {
  const { news } = CATALOGS[id];

  it("tell the same versions, none later than the app", () => {
    expect(news.map((it) => it.version)).toEqual(mg.news.map((it) => it.version));
    expect(isLater(news[0].version, version)).toBe(false);
    expect(news.every(({ notes }) => notes.length > 0)).toBe(true);
  });

  it("go from the latest to the oldest", () => {
    news
      .slice(1)
      .forEach((older, rank) => expect(isLater(news[rank].version, older.version)).toBe(true));
  });

  it("give each novelty a name", () => {
    const unnamed = news.flatMap(({ notes }) => notes).filter((note) => !titled(note).title);
    expect(unnamed).toEqual([]);
  });
});
