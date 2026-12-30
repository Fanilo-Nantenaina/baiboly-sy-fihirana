import type { mg } from "../mg";
import { device } from "./device";

export const settings: Pick<
  typeof mg,
  | "language"
  | "churchSettings"
  | "appearance"
  | "textSettings"
  | "readingSettings"
  | "homeSettings"
  | "reminders"
  | "offline"
  | "reset"
  | "backup"
> = {
  language: {
    title: "Language",
    note: "This changes the language of the app. The Bible, the hymns, the readings and the liturgy stay in Malagasy.",
  },
  churchSettings: {
    seriesOf: (series, year) => `${series} for the liturgical year ${year}`,
    noSeries: "Not chosen yet",
    readings: "Readings",
    readingsUntil: (date) => `Readings until ${date}`,
    checkedOn: (date) => `Last checked on ${date}`,
    updatesItself: "Updated automatically from the FJKM website",
    refresh: "Update",
    refreshing: "Searching…",
    refreshed: "The readings are up to date",
    notRefreshed: "The FJKM website cannot be reached. Check the connection.",
  },
  appearance: {
    title: "Appearance",
    mode: "Theme",
    modes: { light: "Light", dark: "Dark", system: `Same as the ${device}` },
    colors: "Colours",
    palettes: {
      lova: "Heritage",
      ala: "Forest",
      ranomasina: "Ocean",
      volamena: "Gold",
      volomparasy: "Violet",
      vato: "Stone",
    },
    black: "Pure black",
    blackDetail: "For OLED screens, with the dark theme",
    contrast: "High contrast",
    contrastDetail: "Sharper text and colours",
    stillness: "Reduced motion",
    stillnessDetail: "Removes the animated transitions",
  },
  textSettings: {
    font: "Font",
    fonts: { serif: "Serif", sans: "Sans", readable: "Easy to read" },
    layout: "Alignment",
    layouts: { start: "Left", justify: "Justified" },
  },
  readingSettings: {
    title: "Reading",
    options: {
      verseNumbers: { title: "Verse numbers", detail: "Shows the number of each verse" },
      bookLayout: {
        title: "Layout of the book",
        detail: "Paragraphs and lines as in the printed Bible",
      },
      notes: { title: "Notes in the text", detail: "Shows the explanations between [ ]" },
      refrainEveryStanza: {
        title: "Refrain after every stanza",
        detail: "Repeated after each stanza",
      },
      keepAwake: {
        title: "Keep the screen on",
        detail: "The screen does not turn off while reading",
      },
    },
  },
  homeSettings: {
    title: "Home",
    resume: "Last page",
    resumeDetail: "The app opens where you left it",
    first: "First page",
    firstDetail: "The page shown when the app opens",
    blocks: "Contents of “Search”",
    blocksDetail: "What appears, and in which order",
  },
  reminders: {
    title: "Reminders",
    none: "None",
    hour: (hour) => `${hour}:00`,
    refused: "Allow notifications for the app in the phone settings.",
    kinds: {
      eve: {
        title: "Readings for the next day",
        detail: "On the evening before Sundays and feasts",
      },
      verse: { title: "Verse of the day", detail: "Every day" },
    },
  },
  offline: {
    title: "Offline",
    complete: (size) =>
      `All the texts have arrived (${size}): they can be read anywhere, even without a network.`,
    partial: (share, size) => `${share} of the texts have arrived (${size}).`,
    arrived: "Texts received",
    thrifty: "Keep only what I read",
  },
  reset: "Restore the original settings",
  backup: {
    title: "Backup",
    note: "All your data and settings, in a single file to keep or to move to another device.",
    save: "Back up the data",
    notSaved: "The data was not backed up.",
    saveFirst: "Save my current data first",
    lost: "The file holding your data is damaged, so the app started without it. If you have a backup, you can restore it in Settings.",
    fragile:
      "Safari erases what you keep after a week without a visit. A backup, in Settings, lets you get it back.",
    restore: "Restore a backup",
    restored: "Backup restored",
    notRestored: "The backup was not restored. Your data has not changed.",
    warning: (date) => `The backup${date ? ` of ${date}` : ""} will replace your current data.`,
  },
};
