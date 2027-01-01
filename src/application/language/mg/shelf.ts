import type { PaceKind, ScopeKind } from "../../plan/model";
import type { HomeBlock } from "../../settings/home";

const blocks: Record<HomeBlock, string> = {
  sunday: "Alahady ho avy",
  verse: "Andinin-teny androany",
  devotion: "Mofon’aina",
  moments: "Hira mety amin’izao",
  plan: "Drafitra famakiana",
  favorites: "Ankafiziko",
  collections: "Lisitra",
  annotations: "Marika sy naoty",
  history: "Vao novakina",
};

const scopes: Record<ScopeKind, string> = {
  bible: "Manontolo",
  OT: "Taloha",
  NT: "Vaovao",
  book: "Boky iray",
};

const paces: Record<PaceKind, string> = {
  year: "1 taona",
  half: "6 volana",
  quarter: "3 volana",
  chapters: "Toko",
};

export const shelf = {
  home: {
    blocks,
    greeting: "Fiadanana ho anao",
    devotionToday: "Mofon’aina anio",
    devotionPage: "Vakina ao amin’ny fjkm.mg",
    help: "Soratana eto ny laharan’ny hira (452) na ny hira rehetra eo amin’ny solaitrabe (452 37 210), andinin-teny iray na maromaro (Jao 3:16 ; Sal 23), na teny hotadiavina.",
  },
  favorites: {
    entry: (label: string) => `Ankafiziko : ${label}`,
    prayers: "Vavaka tiako",
    emptyWords: "Ho an’ny fonao",
    empty:
      "Tsindriana ny fo eo am-pamakiana, dia ho hita eto ny hira, ny andinin-teny na ny vavaka.",
  },
  history: {
    emptyWords: "Ny dia voalohany",
    empty: "Mbola tsy nisy novakinao.",
  },
  collections: {
    created: "Lisitra vaovao",
    name: "Anaran’ny lisitra",
    change: "Ovana",
    changed: "Vita",
    added: (name: string) => `Tafiditra ao amin’ny « ${name} »`,
    gone: "Tsy misy intsony ity lisitra ity.",
    empty: "Tsy mbola misy ato anatin’ity lisitra ity.",
    noneWords: "Ho an’ny fotoana manaraka",
    none: "Omanina mialoha ny hiran’ny fotoana : omena anarana ny lisitra, dia ampiana ny hira eo am-pamakiana azy.",
    erase: "Fafana ity lisitra ity",
    eraseSure: "Tsindriana indray raha tena hofafana",
  },
  plan: {
    outline: "Vakiana tsikelikely ny Baiboly",
    intro:
      "Vakiana tsikelikely ny Baiboly. Isaky ny misokatra ny drafitra dia ny vakiteny manaraka no aseho, na firy andro na firy andro no lasa.",
    titles: { bible: "Baiboly manontolo", OT: "Testamenta Taloha", NT: "Testamenta Vaovao" },
    scope: "Inona no hovakina ?",
    scopes,
    book: "Boky",
    pace: "Hafiriana ?",
    paces,
    chaptersPerDay: "Toko isan’andro",
    chapters: (count: number) => `${count} toko`,
    days: (count: number) => `${count} andro`,
    versesPerDay: (count: number) => `${count} andininy eo ho eo isan’andro.`,
    finishes: (date: string) => `Vita amin’ny ${date}, raha vakina isan’andro.`,
    finishesAbout: (date: string) =>
      `Vita amin’ny ${date} eo ho eo, raha vakina isan’andro. Azonao atao ny mijanona dia manohy : tsy misy tara.`,
    start: "Atomboka",
    started: "Tafatsangana ny drafitra",
    startAnother: "Hanomboka drafitra hafa",
    replaceSure: "Tsindriana indray hanoloana ny drafitra ankehitriny",
    stop: "Ajanona ity drafitra ity",
    stopSure: "Tsindriana indray raha tena hajanona",
    today: "Vakiteny anio",
    todayDone: "Vita ny anio · Manaraka",
    finished: "Vita ny drafitra",
    unread: "Ho vakina",
    read: "Voavaky",
    readStep: (step: string) => `Voavaky : ${step}`,
    markRead: "Vita",
    next: (step: string) => `Manaraka : ${step}`,
    thanks: (title: string) => `Vita ny drafitra : ${title}. Misaotra an’Andriamanitra !`,
  },
};
