import type { Words } from "./model";

export const fr: Words = {
  title: "Télécharger Baiboly sy Fihirana",
  description: "Bible, cantiques, liturgie et perikopa en malgache, même sans Internet.",
  get: "Télécharger",
  choose: "Choisir mon appareil",
  getAndroid: "Télécharger pour Android",
  openApp: "Ouvrir l’app",
  all: "Pour tous les appareils",
  apple: "iPhone et iPad",
  computer: "Ordinateur",
  androidFile: "Android 7 et suivants",
  inBrowser: "Dans le navigateur",
  help: "Aide à l’installation",
  questions: [
    {
      ask: "Comment l’installer sur Android ?",
      answer:
        "Le fichier reçu s’ouvre d’un appui. Si Android demande s’il peut installer une app venue du navigateur, l’autorisation se donne une fois, puis « Installer ». Sur un téléphone trop ancien pour elle, l’app reste disponible dans le navigateur.",
    },
    {
      ask: "Comment faire sur iPhone et iPad ?",
      answer:
        "Dans Safari, une fois l’app ouverte : « Partager », puis « Sur l’écran d’accueil ». Elle s’ouvre ensuite comme toutes les autres.",
    },
    {
      ask: "Comment faire sur un ordinateur ?",
      answer:
        "Dans Chrome ou Edge, une icône d’installation apparaît au bout de la barre d’adresse. L’app marche aussi sans être installée.",
    },
    {
      ask: "Faut-il Internet pour s’en servir ?",
      answer:
        "Non. Seule la première ouverture en a besoin, pour moins de 2 Mo dans le navigateur. Le perikopa FJKM est le seul texte mis à jour en ligne, car il paraît au fil des mois.",
    },
    {
      ask: "Comment se font les mises à jour ?",
      answer:
        "L’app signale une nouvelle version, la télécharge, l’installe et se rouvre. Les favoris, les listes et les notes sont conservés.",
    },
  ],
  top: "Retour en haut",
  code: "Le code",
  languages: "Langue",
};
