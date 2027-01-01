import { calendarIn } from "../../../domain/dates";
import type { FailureCode } from "../../../domain/failure";
import { unitsIn } from "../../../domain/units";

const NOT_DONE = "Tsy nety ilay asa.";

const failures: Record<FailureCode, string> = {
  storage: "Tsy azo ny fitehirizana. Tsy voatahiry izay vao novaina.",
  content: "Tsy voavaky io soratra io.",
  not_found: "Tsy hita izay notadiavina.",
  request: NOT_DONE,
  network: "Tsy azo ny aterineto. Mila jerena ny fifandraisana.",
  backup: "Tsy tahirin’ity app ity io rakitra io.",
  device: NOT_DONE,
  unexpected: NOT_DONE,
};

export const general = {
  /** Entre deux textes au choix. */
  or: "na",
  dates: calendarIn({
    months: [
      "Janoary",
      "Febroary",
      "Martsa",
      "Aprily",
      "Mey",
      "Jona",
      "Jolay",
      "Aogositra",
      "Septambra",
      "Oktobra",
      "Novambra",
      "Desambra",
    ],
    weekdays: ["Alahady", "Alatsinainy", "Talata", "Alarobia", "Alakamisy", "Zoma", "Sabotsy"],
  }),
  units: unitsIn({ locale: "fr", percent: " %", megabytes: " Mo" }),
  failures,
  actions: {
    add: "Ampiana",
    back: "Hiverina",
    cancel: "Aoka ihany",
    close: "Akatona",
    copy: "Adikaina",
    erase: "Fafana",
    next: "Manaraka",
    open: "Sokafana",
    previous: "Teo aloha",
    remove: "Esorina",
    restore: "Averina",
    save: "Tehirizina",
    share: "Zaraina",
    filter: "Sivana",
    lower: (item: string) => `Ampidinina ny ${item}`,
    openItem: (item: string) => `Sokafana ${item}`,
    raise: (item: string) => `Akarina ny ${item}`,
    removeItem: (item: string) => `Esorina ny ${item}`,
    reopenApp: "Sokafana indray ny app",
    showAll: (count: number) => `Aseho avokoa (${count})`,
    showLess: "Ahena",
  },
  done: {
    copied: "Voadika",
    imageSaved: "Voatahiry ny sary",
    saved: "Voatahiry",
  },
  tabs: {
    ask: "Hitady",
    bible: "Baiboly",
    hymns: "Fihirana",
    sunday: "Alahady",
    liturgy: "Litorjia",
  },
  dock: { label: "Fizarana", all: "Rehetra", around: "Teo aloha sy manaraka" },
  pages: {
    about: "Momba ny app",
    aboutDetail: "Loharano, alalana, tsiambaratelo ary fepetra",
    annotations: "Marika sy naoty",
    collections: "Lisitra",
    favorites: "Ankafiziko",
    history: "Vao novakina",
    marks: "Marika",
    plan: "Drafitra famakiana",
    prayers: "Vavaka sy fanekem-pinoana",
    rites: "Sakramenta sy fombam-piangonana",
    ritesDetail: "Batisa, fanambadiana, fandevenana ary ny hafa",
    service: "Hanaraka ny fotoam-pivavahana",
    settings: "Fikirana",
    update: "Fanavaozana",
    order: (church: string) => `Fandaharana ${church}`,
    wholeYear: (lectionary: string) => `${lectionary} manontolo`,
  },
};
