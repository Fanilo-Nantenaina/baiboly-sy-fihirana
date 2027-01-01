import type { Words } from "./model";

export const en: Words = {
  title: "Download Baiboly sy Fihirana",
  description: "The Malagasy Bible, hymns, liturgy and perikopa, even without Internet.",
  get: "Download",
  choose: "Choose my device",
  getAndroid: "Download for Android",
  openApp: "Open the app",
  all: "For every device",
  apple: "iPhone and iPad",
  computer: "Computer",
  androidFile: "Android 7 and later",
  inBrowser: "In the browser",
  help: "Help with installing",
  questions: [
    {
      ask: "How is it installed on Android?",
      answer:
        "The downloaded file opens with a tap. If Android asks whether the browser may install apps, that permission is given once, then “Install”. On a phone too old for it, the app still works in the browser.",
    },
    {
      ask: "What about iPhone and iPad?",
      answer:
        "In Safari, once the app is open: “Share”, then “Add to Home Screen”. It then opens like any other app.",
    },
    {
      ask: "What about a computer?",
      answer:
        "In Chrome or Edge, an install icon appears at the end of the address bar. The app also works without being installed.",
    },
    {
      ask: "Does it need the Internet?",
      answer:
        "No. Only the first opening does, for less than 2 MB in the browser. The FJKM perikopa is the one text updated online, as it is published month by month.",
    },
    {
      ask: "How is it updated?",
      answer:
        "The app announces a new version, downloads it, installs it and opens again. Favourites, lists and notes are kept.",
    },
  ],
  top: "Back to top",
  code: "The code",
  languages: "Language",
};
