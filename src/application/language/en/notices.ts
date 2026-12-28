import type { Notice, NoticeId, Notices } from "../../about/notices";

const app: Record<NoticeId, Notice> = {
  permissions: {
    title: "App permissions",
    summary: "Which ones, and what for",
    opening:
      "You are only asked for notifications and for installing a new version. Both can be refused: the app still works.",
    parts: [
      {
        title: "Internet",
        text: "To look for a new version and to receive the latest FJKM readings. The Bible, the hymns, the liturgy and the prayers are already in the app and can be read even without a network.",
      },
      {
        title: "Notifications",
        text: "For the reminders turned on in the Settings: the verse of the day and the readings for the next day.",
      },
      {
        title: "Exact alarms",
        text: "So that these reminders arrive at the chosen time.",
      },
      {
        title: "Phone start-up",
        text: "To set the reminders again after the phone has been turned off.",
      },
      {
        title: "Installing apps",
        text: "To install a new version when you agree to it.",
      },
      {
        title: "What is not asked for",
        text: "The app does not need your location, your contacts, the camera, the microphone or your files.",
      },
    ],
  },
  disclaimer: {
    title: "Disclaimer",
    summary: "What to expect from the app",
    opening:
      "This app is a personal work. It does not come from the FLM, the FJKM or the Catholic Church, and does not represent them.",
    parts: [
      {
        title: "The texts",
        text: "The texts come from books and websites that are free to read, and were then checked and corrected. Mistakes may remain: where they differ, the printed book is right.",
      },
      {
        title: "The order of service",
        text: "The readings and the order of service may change. Your church decides what is read and done.",
      },
      {
        title: "Your data",
        text: "Your favourites, lists and highlights exist only on your phone. The Settings can make a backup, to restore if the phone is lost or replaced.",
      },
    ],
  },
  privacy: {
    title: "Privacy",
    summary: "Nothing is collected about you",
    opening:
      "No account, no advertising, no tracking of how you use the app. Its author does not know who uses it or what is read in it.",
    parts: [
      {
        title: "What is saved",
        text: "Your favourites, lists, highlights, notes, reading plan and settings stay on your phone. If Android backup is turned on, it also copies them to your own account. Problems met by the app are recorded there too: nobody receives them unless you share them.",
      },
      {
        title: "What comes from the internet",
        text: "New versions come from github.com, and readings from fjkm.mg if FJKM is the chosen church. Like any website, they see your IP address; nothing else is sent.",
      },
      {
        title: "What you share",
        text: "When you share a hymn, a verse or a picture, the app you chose receives it.",
      },
      {
        title: "Deletion",
        text: "Everything the app saved on the phone goes away when the app is uninstalled.",
      },
    ],
  },
  terms: {
    title: "Terms of use",
    summary: "Free, and open source",
    opening: "The app is free, for everyone who wants to read, sing and pray.",
    parts: [
      {
        title: "The code",
        text: "The code can be read, used and changed under the MIT licence. It is at github.com/Fanilo-Nantenaina/baiboly-sy-fihirana.",
      },
      {
        title: "Copyright",
        text: "The hymns, liturgies and prayers belong to their authors and to each church. They are shown here for worship: printing or selling them requires the consent of their owners.",
      },
      {
        title: "No warranty",
        text: "The app is provided as it is. Its author is not responsible for possible mistakes or loss of data.",
      },
    ],
  },
};

const browser: Partial<Record<NoticeId, Notice>> = {
  disclaimer: {
    ...app.disclaimer,
    parts: [
      ...app.disclaimer.parts.slice(0, 2),
      {
        title: "Your data",
        text: "Your favourites, lists and highlights exist only in this browser. An iPhone may erase them if the app is not on the Home Screen and is not opened for a week. The Settings can make a backup to restore.",
      },
    ],
  },
  privacy: {
    ...app.privacy,
    parts: [
      {
        title: "What is saved",
        text: "Your favourites, lists, highlights, notes, reading plan and settings stay in this browser. They are not sent anywhere. Problems met by the app are recorded there too: nobody receives them unless you share them.",
      },
      {
        title: "What comes from the internet",
        text: "The app and the texts come from github.io. Like any website, it sees your IP address and the files requested. Once all the texts have arrived, only new versions are downloaded.",
      },
      {
        title: "Counting visits",
        text: "Once a day, the app asks github.com for a small file, and the number of requests counts the visits. github.com sees your IP address, but no name, no mark and no page read goes with it.",
      },
      app.privacy.parts[2],
      {
        title: "Deletion",
        text: "Everything the app saved goes away when the data of this site is cleared in the browser, or when the app is uninstalled.",
      },
    ],
  },
};

export const notices: Notices = { app, browser };
