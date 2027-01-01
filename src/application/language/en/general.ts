import { calendarIn } from "../../../domain/dates";
import type { FailureCode } from "../../../domain/failure";
import { unitsIn } from "../../../domain/units";
import type { mg } from "../mg";

const NOT_DONE = "That did not work.";

const failures: Record<FailureCode, string> = {
  storage: "Storage is not available. The last change was not saved.",
  content: "This text could not be read.",
  not_found: "Nothing matches this search.",
  request: NOT_DONE,
  network: "No network. Check the connection.",
  backup: "This file is not a backup of this app.",
  device: NOT_DONE,
  unexpected: NOT_DONE,
};

export const general: Pick<
  typeof mg,
  "or" | "dates" | "units" | "failures" | "actions" | "done" | "tabs" | "dock" | "pages"
> = {
  or: "or",
  dates: calendarIn({
    months: [
      "January",
      "February",
      "March",
      "April",
      "May",
      "June",
      "July",
      "August",
      "September",
      "October",
      "November",
      "December",
    ],
    weekdays: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
  }),
  units: unitsIn({ locale: "en", percent: "%", megabytes: " MB" }),
  failures,
  actions: {
    add: "Add",
    back: "Back",
    cancel: "Cancel",
    close: "Close",
    copy: "Copy",
    erase: "Delete",
    next: "Next",
    open: "Open",
    previous: "Previous",
    remove: "Remove",
    restore: "Restore",
    save: "Save",
    share: "Share",
    filter: "Filter",
    lower: (item) => `Move “${item}” down`,
    openItem: (item) => `Open ${item}`,
    raise: (item) => `Move “${item}” up`,
    removeItem: (item) => `Remove ${item}`,
    reopenApp: "Reopen the app",
    showAll: (count) => `Show all (${count})`,
    showLess: "Show less",
  },
  done: {
    copied: "Copied",
    imageSaved: "Picture saved",
    saved: "Saved",
  },
  tabs: {
    ask: "Search",
    bible: "Bible",
    hymns: "Hymns",
    sunday: "Sunday",
    liturgy: "Liturgy",
  },
  dock: { label: "Sections", all: "More", around: "Previous and next" },
  pages: {
    about: "About",
    aboutDetail: "Sources, permissions, privacy and terms",
    annotations: "Highlights and notes",
    collections: "Lists",
    favorites: "Favourites",
    history: "Recently read",
    marks: "Highlights",
    plan: "Reading plan",
    prayers: "Prayers and creeds",
    rites: "Sacraments and ceremonies",
    ritesDetail: "Baptism, wedding, funeral and the rest",
    service: "Follow the service",
    settings: "Settings",
    update: "Update",
    order: (church) => `${church} order of service`,
    wholeYear: (lectionary) => `${lectionary}, the whole year`,
  },
};
