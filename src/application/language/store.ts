import { useSyncExternalStore } from "react";
import { LANGUAGE_KEY, languageOf, type Language } from "../../domain/language";
import { isText } from "../../domain/shape";
import { readStored, writeIfPossible } from "../../infrastructure/storage";
import { CATALOGS, type Words } from "./catalogs";

let current = languageOf(readStored(LANGUAGE_KEY, isText));
const listeners = new Set<() => void>();

const follow = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};
const language = () => current;

/** Le lecteur d’écran prononce l’interface dans sa langue ; les textes portent la leur. */
const declare = () => void (document.documentElement.lang = current);
declare();

/** L’interface change de langue sur-le-champ ; les textes gardent la leur. */
export function speak(next: Language) {
  current = next;
  declare();
  writeIfPossible(LANGUAGE_KEY, next);
  listeners.forEach((listener) => listener());
}

export const useLanguage = (): Language => useSyncExternalStore(follow, language);

export const useWords = (): Words => CATALOGS[useLanguage()];

/** Hors d’un composant : une panne se dit même quand rien ne peut s’afficher. */
export const currentWords = (): Words => CATALOGS[current];
