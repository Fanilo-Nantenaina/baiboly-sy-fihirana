import { enumerated } from "../../../domain/lists";
import { seriesNumbers } from "../../../domain/series";
import type { mg } from "../mg";
import { counted } from "./plural";

export const worship: Pick<typeof mg, "church" | "sunday" | "service"> = {
  church: {
    title: "Church",
    question: "Which is your church?",
    explanation:
      "The hymns, the readings and the liturgy will follow it. It can be changed at any time in the Settings.",
    hymnals: (count) => counted(count, "hymnal"),
    later: "Look around first",
  },
  sunday: {
    flourish: "Let us go to the house of the Lord",
    changeDate: (day) => `Change the date: ${day}`,
    days: "Sundays and feasts",
    next: "Next Sunday",
    whichSeries: "Which series does your church follow this liturgical year?",
    seriesTitle: "Series of readings",
    series: (group) =>
      "Series " + enumerated(seriesNumbers(group), { two: " and ", last: " and " }),
    yearLetter: (letter) => `Year ${letter}`,
    liturgicalYear: "Liturgical year",
    unpublished: "The readings for this date are not in the app yet.",
    readTogether: "Read the texts together",
    listHymns: "Make a list of the hymns",
    hymns: (numbers) => `Hymns ${numbers}`,
    prayer: "Prayer of the day",
    colours: {
      white: "White",
      green: "Green",
      red: "Red",
      violet: "Violet",
      black: "Black",
    },
  },
  service: {
    title: "Service",
    flourish: "In the beauty of holiness",
    parts: "Parts of the service",
    partsOf: (title) => `Parts: ${title}`,
    hymns: "Hymns",
    readings: "Readings",
    noLiturgy: (church) =>
      `The ${church} liturgy is not in the app yet: this page shows the hymns and the readings.`,
    communion: "Holy Communion",
    askCommunion: "Is there Holy Communion at this service?",
    occasions: {
      communion: { title: "With Holy Communion", short: "With Communion" },
      no_communion: { title: "Without Holy Communion", short: "No Communion" },
    },
    skipped: (first, last) => `Parts ${first} to ${last} are skipped.`,
  },
};
