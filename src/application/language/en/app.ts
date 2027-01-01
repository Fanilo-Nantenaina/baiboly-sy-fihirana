import type { mg } from "../mg";
import { device } from "./device";

export const app: Pick<
  typeof mg,
  "overture" | "arrivals" | "install" | "start" | "updates" | "journal" | "about"
> = {
  overture: "Your word is a lamp to my feet",
  arrivals: {
    coming: "The texts are arriving…",
    offline: "No network. The texts will arrive when it is back.",
  },
  install: {
    title: `The app can be installed on this ${device}`,
    steps: ["Tap", "Share, then “Add to Home Screen”."],
    promise: "It will open like any other app, even without a network.",
    moving:
      "What you keep here does not follow on its own: a backup, in Settings, carries it over.",
    accept: "Install",
    understood: "Got it",
  },
  start: {
    label: "Opening",
    welcome: "Welcome",
    welcomeBack: "Welcome back",
    page: (page, total) => `Page ${page} of ${total}`,
    tour: "What the app can do",
    ways: {
      ask: "A hymn number (452), a verse (Jao 3:16) or a word (fitiavana), all in one bar.",
      sunday: "The readings, the hymns and the order of service for a given day.",
      all: "Prayers, reading plan, favourites, lists and settings.",
    },
    begin: "Start",
    goOn: "Continue",
    later: "Later",
    news: (version) => `What is new in ${version}`,
    update: (version) => `New version: ${version}`,
  },
  updates: {
    version: (version) => `Version ${version}`,
    available: "New version available",
    newVersion: "New version",
    yours: (version) => `Yours is ${version}`,
    current: "Installed version",
    seeNews: "See what is new",
    news: "What is new",
    update: "Update",
    resume: (progress) => `Resume the update (${progress})`,
    updating: "Updating the app",
    installing: "Installing, then the app reopens…",
    stop: "Stop",
    reopens:
      "The app then reopens on the page you left. Favourites, lists, highlights and settings are kept.",
    check: "Check for an update",
    checking: "Checking…",
    checksItself:
      "The app checks by itself each time it opens, when there is a network. Nothing is downloaded without your consent.",
    upToDate: "The app is up to date.",
    unreachable: "GitHub cannot be reached. Check the connection.",
    interrupted: "The download was interrupted. It will resume with the network.",
    notInstalled: "The new version was not installed.",
  },
  journal: {
    title: "Recorded problems",
    note: `They stay on this ${device} and are never sent by themselves. Sharing them with the author of the app helps to fix them.`,
    show: (count) => `See the record (${count})`,
  },
  about: {
    author: "Made by Fanilo Nantenaina",
    words: `The Bible, the hymns, the liturgy and the prayers on one ${device}: to read anywhere, even without a network.`,
    sources: "Sources",
    sourceList: [
      { title: "Malagasy Bible of 1865", detail: "MG-Bible-65, compared with the 1889 edition" },
      { title: "FFPM, Fanampiny and Antema hymnals", detail: "Fihirana-FFPM, fihirana.org" },
      { title: "Catholic hymns and masses", detail: "katolika.org" },
      {
        title: "Readings and Mofon’aina",
        detail: "Perikopa FLM, fjkm.mg, fjkmbrest.fr, katolika.org",
      },
      { title: "Liturgies and prayers", detail: "The books of each church" },
      {
        title: "Piano",
        detail:
          "“Salamander Grand Piano” by Alexander Holm (CC BY 3.0): one note in three, shortened and compressed",
      },
    ],
    rights:
      "App © 2026 Fanilo Nantenaina. The contents (Bible, hymns, liturgies, readings and prayers) belong to their respective owners.",
  },
};
