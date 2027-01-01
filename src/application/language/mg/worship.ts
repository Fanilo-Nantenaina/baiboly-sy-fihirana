import { enumerated } from "../../../domain/lists";
import { seriesNumbers } from "../../../domain/series";

export const worship = {
  church: {
    title: "Fiangonana",
    question: "Iza amin’ireo ny fiangonanao ?",
    explanation:
      "Hanaraka azy ny fihirana, ny vakiteny ary ny litorjia. Azo ovaina ao amin’ny Fikirana foana izany.",
    hymnals: (count: number) => `Fihirana ${count}`,
    later: "Hijery fotsiny aloha",
  },
  sunday: {
    flourish: "Ho any an-tranon’i Jehovah",
    changeDate: (day: string) => `Ovana ny daty : ${day}`,
    days: "Alahady sy fety",
    next: "Alahady ho avy",
    whichSeries: "Andiany fahafiry no ampiasain’ny fiangonanao amin’ity taona litorjika ity ?",
    seriesTitle: "Andiany perikopa",
    series: (group: number[]) =>
      `Andiany ${enumerated(seriesNumbers(group), { two: " sy ", last: " ary " })}`,
    yearLetter: (letter: string) => `Taona ${letter}`,
    liturgicalYear: "Taona litorjika",
    unpublished: "Tsy mbola ao anatin’ny app ny perikopa amin’ity daty ity.",
    readTogether: "Vakiana miaraka ireo andinin-teny",
    listHymns: "Atao lisitra ireo hira",
    hymns: (numbers: string) => `Hira ${numbers}`,
    prayer: "Vavaka voatendry",
    colours: {
      white: "Fotsy",
      green: "Maitso",
      red: "Mena",
      violet: "Volomparasy",
      black: "Mainty",
    },
  },
  service: {
    title: "Fotoam-pivavahana",
    flourish: "Amin’ny fihaingoana masina",
    parts: "Fizaran’ny fotoana",
    partsOf: (title: string) => `Fizaran’ny ${title.toLowerCase()}`,
    hymns: "Hira",
    readings: "Vakiteny",
    noLiturgy: (church: string) =>
      `Mbola tsy ao amin’ny app ny litorjia ${church} : ny hira sy ny vakiteny no hita eto.`,
    communion: "Fanasan’ny Tompo",
    askCommunion: "Misy Fanasan’ny Tompo ve amin’ity fotoam-pivavahana ity ?",
    occasions: {
      communion: { title: "Misy Fanasan’ny Tompo", short: "Misy Fanasana" },
      no_communion: { title: "Tsy misy Fanasana", short: "Tsy misy Fanasana" },
    },
    skipped: (first: string, last: string) => `Dinganina ny fizarana ${first} hatramin’ny ${last}.`,
  },
};
