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
    title: "Langue",
    note: "Ce choix change la langue de l’app. La Bible, les cantiques, les lectures et la liturgie restent en malgache.",
  },
  churchSettings: {
    seriesOf: (series, year) => `${series} pour l’année liturgique ${year}`,
    noSeries: "Pas encore choisie",
    readings: "Lectures",
    readingsUntil: (date) => `Lectures jusqu’au ${date}`,
    checkedOn: (date) => `Dernière vérification le ${date}`,
    updatesItself: "Mises à jour d’elles-mêmes depuis le site de la FJKM",
    refresh: "Mettre à jour",
    refreshing: "Recherche…",
    refreshed: "Les lectures sont à jour",
    notRefreshed: "Le site de la FJKM est inaccessible. La connexion est à vérifier.",
  },
  appearance: {
    title: "Apparence",
    mode: "Thème",
    modes: { light: "Clair", dark: "Sombre", system: `Selon ${device.the}` },
    colors: "Couleurs",
    palettes: {
      lova: "Héritage",
      ala: "Forêt",
      ranomasina: "Océan",
      volamena: "Or",
      volomparasy: "Violet",
      vato: "Pierre",
    },
    black: "Noir complet",
    blackDetail: "Pour les écrans OLED, avec le thème sombre",
    contrast: "Contraste élevé",
    contrastDetail: "Texte et couleurs plus nets",
    stillness: "Mouvements réduits",
    stillnessDetail: "Supprime les transitions animées",
  },
  textSettings: {
    font: "Police",
    fonts: { serif: "Serif", sans: "Sans", readable: "Lisible" },
    layout: "Alignement",
    layouts: { start: "À gauche", justify: "Justifié" },
  },
  readingSettings: {
    title: "Lecture",
    options: {
      verseNumbers: { title: "Numéros de verset", detail: "Affiche le numéro des versets" },
      bookLayout: {
        title: "Mise en page du livre",
        detail: "Paragraphes et lignes comme dans la Bible imprimée",
      },
      notes: { title: "Notes du texte", detail: "Affiche les explications entre [ ]" },
      refrainEveryStanza: {
        title: "Refrain à chaque strophe",
        detail: "Répété après chaque strophe",
      },
      keepAwake: {
        title: "Écran toujours allumé",
        detail: "L’écran ne s’éteint pas pendant la lecture",
      },
    },
  },
  homeSettings: {
    title: "Accueil",
    resume: "Dernière page",
    resumeDetail: "L’app s’ouvre là où elle a été quittée",
    first: "Première page",
    firstDetail: "La page montrée à l’ouverture de l’app",
    blocks: "Contenu de « Chercher »",
    blocksDetail: "Ce qui s’affiche, et dans quel ordre",
  },
  reminders: {
    title: "Rappels",
    none: "Aucun",
    hour: (hour) => `${hour} h`,
    refused: "Les notifications de l’app sont à autoriser dans les réglages du téléphone.",
    kinds: {
      eve: {
        title: "Lectures du lendemain",
        detail: "La veille au soir des dimanches et des fêtes",
      },
      verse: { title: "Verset du jour", detail: "Chaque jour" },
    },
  },
  offline: {
    title: "Hors ligne",
    complete: (size) =>
      `Tous les textes sont arrivés (${size}) : ils se lisent partout, même sans réseau.`,
    partial: (share, size) => `${share} des textes sont arrivés (${size}).`,
    arrived: "Textes arrivés",
    thrifty: "Ne garder que ce que je lis",
  },
  reset: "Rétablir les réglages d’origine",
  backup: {
    title: "Sauvegarde",
    note: "Toutes vos données et vos réglages, dans un seul fichier à garder ou à transférer vers un autre appareil.",
    save: "Sauvegarder les données",
    notSaved: "Les données ne sont pas sauvegardées.",
    saveFirst: "Sauvegarder d’abord mes données actuelles",
    lost: "Le fichier de vos données est abîmé : l’app est repartie sans elles. Si vous avez une sauvegarde, elle se restaure dans les Réglages.",
    fragile:
      "Safari efface ce que vous gardez après une semaine sans visite. Une sauvegarde, dans les Réglages, permet de le retrouver.",
    restore: "Restaurer une sauvegarde",
    restored: "Sauvegarde restaurée",
    notRestored: "La sauvegarde n’est pas restaurée. Vos données n’ont pas changé.",
    warning: (date) =>
      `La sauvegarde${date ? ` du ${date}` : ""} remplacera vos données actuelles.`,
  },
};
