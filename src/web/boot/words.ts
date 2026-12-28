import { LANGUAGE_KEY, languageOf, type Language } from "../../domain/language";

interface BootWords {
  coming: (percent: number) => string;
  firstTexts: string;
  offline: string;
  unsupported: string;
}

const WORDS: Record<Language, BootWords> = {
  mg: {
    coming: (percent) => `Alaina ny app : ${percent} %`,
    firstTexts: "Alaina ny soratra voalohany…",
    offline: "Tsy misy aterineto. Hitohy ho azy rehefa miverina.",
    unsupported: "Tsy mandeha amin’ity navigateur ity ny app. Ilaina ny kinova vaovao kokoa.",
  },
  fr: {
    coming: (percent) => `L’app arrive : ${percent} %`,
    firstTexts: "Les premiers textes arrivent…",
    offline: "Pas de réseau. La suite arrivera d’elle-même à son retour.",
    unsupported:
      "L’app ne fonctionne pas dans ce navigateur. Une version plus récente est nécessaire.",
  },
  en: {
    coming: (percent) => `The app is arriving: ${percent}%`,
    firstTexts: "The first texts are arriving…",
    offline: "No network. It will go on by itself when it is back.",
    unsupported: "The app does not work in this browser. A newer version is needed.",
  },
};

/** L’app garde ce choix ; elle n’est pas encore là pour le dire. */
function kept(): unknown {
  try {
    return JSON.parse(localStorage.getItem(LANGUAGE_KEY) ?? "null");
  } catch {
    return null;
  }
}

export const words = WORDS[languageOf(kept())];
