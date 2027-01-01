import { enumerated } from "../../../domain/lists";
import { seriesNumbers } from "../../../domain/series";
import type { mg } from "../mg";
import { counted } from "./plural";

export const worship: Pick<typeof mg, "church" | "sunday" | "service"> = {
  church: {
    title: "Église",
    question: "Quelle est votre Église ?",
    explanation:
      "Les cantiques, les lectures et la liturgie la suivront. Ce choix se change à tout moment dans les Réglages.",
    hymnals: (count) => counted(count, "recueil"),
    later: "Regarder d’abord",
  },
  sunday: {
    flourish: "Allons à la maison de l’Éternel",
    changeDate: (day) => `Changer de date : ${day}`,
    days: "Dimanches et fêtes",
    next: "Dimanche prochain",
    whichSeries: "Quelle série votre Église suit-elle cette année liturgique ?",
    seriesTitle: "Série de lectures",
    series: (group) =>
      `Série${group.length > 1 ? "s" : ""} ` +
      enumerated(seriesNumbers(group), { two: " et ", last: " et " }),
    yearLetter: (letter) => `Année ${letter}`,
    liturgicalYear: "Année liturgique",
    unpublished: "Les lectures de cette date ne sont pas encore dans l’app.",
    readTogether: "Lire les textes ensemble",
    listHymns: "Mettre les cantiques en liste",
    hymns: (numbers) => `Cantiques ${numbers}`,
    prayer: "Prière du jour",
    colours: {
      white: "Blanc",
      green: "Vert",
      red: "Rouge",
      violet: "Violet",
      black: "Noir",
    },
  },
  service: {
    title: "Culte",
    flourish: "Avec des ornements sacrés",
    parts: "Parties du culte",
    partsOf: (title) => `Parties : ${title}`,
    hymns: "Cantiques",
    readings: "Lectures",
    noLiturgy: (church) =>
      `La liturgie ${church} n’est pas encore dans l’app : cette page montre les cantiques et les lectures.`,
    communion: "Sainte-Cène",
    askCommunion: "Y a-t-il la Sainte-Cène à ce culte ?",
    occasions: {
      communion: { title: "Avec Sainte-Cène", short: "Avec Cène" },
      no_communion: { title: "Sans Sainte-Cène", short: "Sans Cène" },
    },
    skipped: (first, last) => `Les parties ${first} à ${last} sont passées.`,
  },
};
