import { calendarIn } from "../../../domain/dates";
import type { FailureCode } from "../../../domain/failure";
import { unitsIn } from "../../../domain/units";
import type { mg } from "../mg";

const NOT_DONE = "L’action n’a pas abouti.";

const failures: Record<FailureCode, string> = {
  storage: "L’espace de stockage est inaccessible. Le dernier changement n’est pas enregistré.",
  content: "Ce texte n’a pas pu être lu.",
  not_found: "Rien ne correspond à cette recherche.",
  request: NOT_DONE,
  network: "Pas de réseau. La connexion est à vérifier.",
  backup: "Ce fichier n’est pas une sauvegarde de cette app.",
  device: NOT_DONE,
  unexpected: NOT_DONE,
};

export const general: Pick<
  typeof mg,
  "or" | "dates" | "units" | "failures" | "actions" | "done" | "tabs" | "dock" | "pages"
> = {
  or: "ou",
  dates: calendarIn({
    months: [
      "janvier",
      "février",
      "mars",
      "avril",
      "mai",
      "juin",
      "juillet",
      "août",
      "septembre",
      "octobre",
      "novembre",
      "décembre",
    ],
    weekdays: ["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"],
    first: "1er",
  }),
  units: unitsIn({ locale: "fr", percent: " %", megabytes: " Mo" }),
  failures,
  actions: {
    add: "Ajouter",
    back: "Retour",
    cancel: "Annuler",
    close: "Fermer",
    copy: "Copier",
    erase: "Effacer",
    next: "Suivant",
    open: "Ouvrir",
    previous: "Précédent",
    remove: "Retirer",
    restore: "Restaurer",
    save: "Enregistrer",
    share: "Partager",
    filter: "Filtrer",
    lower: (item) => `Descendre « ${item} »`,
    openItem: (item) => `Ouvrir ${item}`,
    raise: (item) => `Monter « ${item} »`,
    removeItem: (item) => `Retirer ${item}`,
    reopenApp: "Rouvrir l’app",
    showAll: (count) => `Tout afficher (${count})`,
    showLess: "Réduire",
  },
  done: {
    copied: "Copié",
    imageSaved: "Image enregistrée",
    saved: "Enregistré",
  },
  tabs: {
    ask: "Chercher",
    bible: "Bible",
    hymns: "Cantiques",
    sunday: "Dimanche",
    liturgy: "Liturgie",
  },
  dock: { label: "Rubriques", all: "Plus", around: "Précédent et suivant" },
  pages: {
    about: "À propos",
    aboutDetail: "Sources, autorisations, confidentialité et conditions",
    annotations: "Surlignages et notes",
    collections: "Listes",
    favorites: "Favoris",
    history: "Lus récemment",
    marks: "Surlignages",
    plan: "Plan de lecture",
    prayers: "Prières et confessions de foi",
    rites: "Sacrements et cérémonies",
    ritesDetail: "Baptême, mariage, enterrement et le reste",
    service: "Suivre le culte",
    settings: "Réglages",
    update: "Mise à jour",
    order: (church) => `Ordre du culte ${church}`,
    wholeYear: (lectionary) => `${lectionary}, toute l’année`,
  },
};
