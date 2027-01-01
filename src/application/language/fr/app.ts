import type { mg } from "../mg";
import { device } from "./device";

export const app: Pick<
  typeof mg,
  "overture" | "arrivals" | "install" | "start" | "updates" | "journal" | "about"
> = {
  overture: "Ta parole est une lampe à mes pieds",
  arrivals: {
    coming: "Les textes arrivent…",
    offline: "Pas de réseau. Les textes arriveront à son retour.",
  },
  install: {
    title: `L’app s’installe sur ${device.the}`,
    steps: ["Toucher", "Partager, puis « Sur l’écran d’accueil »."],
    promise: "Elle s’ouvrira comme toutes les autres, même sans réseau.",
    moving:
      "Ce que vous gardez ici n’y suit pas de lui-même : une sauvegarde, dans les Réglages, l’y emmène.",
    accept: "Installer",
    understood: "Compris",
  },
  start: {
    label: "Ouverture",
    welcome: "Bienvenue",
    welcomeBack: "Bon retour",
    page: (page, total) => `Page ${page} sur ${total}`,
    tour: "Ce que l’app sait faire",
    ways: {
      ask: "Un numéro de cantique (452), un verset (Jao 3:16) ou un mot (fitiavana), dans une seule barre.",
      sunday: "Les lectures, les cantiques et l’ordre du culte pour un jour donné.",
      all: "Prières, plan de lecture, favoris, listes et réglages.",
    },
    begin: "Commencer",
    goOn: "Continuer",
    later: "Plus tard",
    news: (version) => `Nouveautés de la ${version}`,
    update: (version) => `Nouvelle version : ${version}`,
  },
  updates: {
    version: (version) => `Version ${version}`,
    available: "Nouvelle version disponible",
    newVersion: "Nouvelle version",
    yours: (version) => `Version actuelle : ${version}`,
    current: "Version installée",
    seeNews: "Voir les nouveautés",
    news: "Nouveautés",
    update: "Mettre à jour",
    resume: (progress) => `Reprendre la mise à jour (${progress})`,
    updating: "Mise à jour de l’app",
    installing: "Installation, puis l’app se rouvre…",
    stop: "Arrêter",
    reopens:
      "L’app se rouvre ensuite à la page quittée. Les favoris, les listes, les surlignages et les réglages sont conservés.",
    check: "Chercher une mise à jour",
    checking: "Recherche…",
    checksItself:
      "L’app cherche d’elle-même à chaque ouverture, quand il y a du réseau. Rien n’est téléchargé sans votre accord.",
    upToDate: "L’app est à jour.",
    unreachable: "GitHub est inaccessible. La connexion est à vérifier.",
    interrupted: "Le téléchargement s’est interrompu. Il reprendra avec le réseau.",
    notInstalled: "La nouvelle version n’est pas installée.",
  },
  journal: {
    title: "Problèmes enregistrés",
    note: `Ils restent sur ${device.this} et ne partent jamais d’eux-mêmes. Les partager avec l’auteur de l’app l’aide à les corriger.`,
    show: (count) => `Voir le journal (${count})`,
  },
  about: {
    author: "Créée par Fanilo Nantenaina",
    words: `La Bible, les cantiques, la liturgie et les prières dans ${device.one} : à lire partout, même sans réseau.`,
    sources: "Sources",
    sourceList: [
      { title: "Bible malgache de 1865", detail: "MG-Bible-65, comparée à l’édition de 1889" },
      { title: "Recueils FFPM, Fanampiny et Antema", detail: "Fihirana-FFPM, fihirana.org" },
      { title: "Cantiques et messes catholiques", detail: "katolika.org" },
      {
        title: "Lectures et mofon’aina",
        detail: "Perikopa FLM, fjkm.mg, fjkmbrest.fr, katolika.org",
      },
      { title: "Liturgies et prières", detail: "Les livres de chaque Église" },
      {
        title: "Piano",
        detail:
          "« Salamander Grand Piano » d’Alexander Holm (CC BY 3.0) : une note sur trois, raccourcie et compressée",
      },
    ],
    rights:
      "App © 2026 Fanilo Nantenaina. Les contenus (Bible, cantiques, liturgies, lectures et prières) appartiennent à leurs propriétaires respectifs.",
  },
};
