import type { PaletteId } from "../../settings/model";
import { device } from "./device";

const palettes: Record<PaletteId, string> = {
  lova: "Lova",
  ala: "Ala",
  ranomasina: "Ranomasina",
  volamena: "Volamena",
  volomparasy: "Volomparasy",
  vato: "Vato",
};

export const settings = {
  language: {
    title: "Fiteny",
    note: "Ny fitenin’ny app no ovaina eto. Mijanona amin’ny teny malagasy ny Baiboly, ny hira, ny vakiteny ary ny litorjia.",
  },
  churchSettings: {
    seriesOf: (series: string, year: number) => `${series} tamin’ny taona litorjika ${year}`,
    noSeries: "Tsy mbola voafidy",
    readings: "Perikopa",
    readingsUntil: (date: string) => `Perikopa hatramin’ny ${date}`,
    checkedOn: (date: string) => `Nojerena farany ny ${date}`,
    updatesItself: "Havaozina ho azy avy amin’ny tranonkalan’ny FJKM",
    refresh: "Havaozina",
    refreshing: "Mitady…",
    refreshed: "Vaovao ny perikopa",
    notRefreshed: "Tsy azo ny tranonkalan’ny FJKM. Mila jerena ny aterineto.",
  },
  appearance: {
    title: "Endrika",
    mode: "Loko fototra",
    modes: { light: "Mazava", dark: "Maizina", system: `Araka ny ${device}` },
    colors: "Lokon’ny endrika",
    palettes,
    black: "Mainty tanteraka",
    blackDetail: "Ho an’ny efijery OLED, amin’ny loko maizina",
    contrast: "Fifanoherana mafy",
    contrastDetail: "Soratra sy loko mazava kokoa",
    stillness: "Fihetsehana voafetra",
    stillnessDetail: "Esorina ny fiovana mihetsika",
  },
  textSettings: {
    font: "Endriky ny soratra",
    fonts: { serif: "Serif", sans: "Sans", readable: "Mora vakiana" },
    layout: "Fandaharana",
    layouts: { start: "Ankavia", justify: "Mitovy sisiny" },
  },
  readingSettings: {
    title: "Famakiana",
    options: {
      verseNumbers: { title: "Laharan’andininy", detail: "Aseho ny laharan’ny andininy" },
      bookLayout: {
        title: "Filaharana araka ny boky",
        detail: "Fehezan-teny sy andalana toy ny ao amin’ny Baiboly",
      },
      notes: { title: "Fanamarihana", detail: "Aseho ny fanazavana ao anaty [ ]" },
      refrainEveryStanza: {
        title: "Fiverenana isaky ny andininy",
        detail: "Averina aorian’ny andininy tsirairay",
      },
      keepAwake: {
        title: "Efijery mirehitra foana",
        detail: "Tsy maty ny efijery mandritra ny famakiana",
      },
    },
  },
  homeSettings: {
    title: "Fandraisana",
    resume: "Toerana farany",
    resumeDetail: "Misokatra eo amin’ny pejy nilaozana ny app",
    first: "Sokafana voalohany",
    firstDetail: "Ny pejy hita rehefa misokatra ny app",
    blocks: "Ao amin’ny « Hitady »",
    blocksDetail: "Fidina izay hiseho sy ny filaharany",
  },
  reminders: {
    title: "Fampahatsiahivana",
    none: "Tsia",
    hour: (hour: number) => `${hour} ora`,
    refused: "Mila avela hampahatsiahy ny app, ao amin’ny fikiran’ny finday.",
    kinds: {
      eve: {
        title: "Vakiteny ho an’ny ampitso",
        detail: "Ny hariva mialoha ny Alahady sy ny fety",
      },
      verse: { title: "Andinin-teny androany", detail: "Isan’andro" },
    },
  },
  offline: {
    title: "Tsy misy aterineto",
    complete: (size: string) =>
      `Tonga avokoa ny soratra (${size}) : azo vakina na aiza na aiza, na tsy misy aterineto aza.`,
    partial: (share: string, size: string) => `Tonga ny ${share} amin’ny soratra (${size}).`,
    arrived: "Soratra efa tonga",
    thrifty: "Izay vakiko ihany no tehirizina",
  },
  reset: "Averina amin’ny fikirana voalohany",
  backup: {
    title: "Tahiry",
    note: "Ny angonao rehetra sy ny fikirana, ao anaty rakitra iray azonao tehirizina na afindra amin’ny fitaovana hafa.",
    save: "Tehirizina ny angonao",
    notSaved: "Tsy voatahiry ny angona.",
    saveFirst: "Tehirizina aloha ny angonao ankehitriny",
    lost: "Simba ny rakitra nitahiry ny angonao, ka nanomboka tamin’ny banga ny app. Raha manana tahiry ianao, dia azo averina ao amin’ny Fikirana.",
    fragile:
      "Fafan’i Safari izay tehirizinao rehefa herinandro tsy nitsidika. Ny tahiry ao amin’ny Fikirana no hamerina azy.",
    restore: "Averina ny tahiry",
    restored: "Tafaverina ny tahiry",
    notRestored: "Tsy tafaverina ny tahiry. Tsy niova ny angonao.",
    warning: (date?: string) =>
      `Hosoloin’ny tahiry${date ? ` tamin’ny ${date}` : ""} ny angonao ankehitriny.`,
  },
};
