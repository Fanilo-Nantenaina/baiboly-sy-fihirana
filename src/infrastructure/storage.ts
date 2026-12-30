import { Failure } from "../domain/failure";
import type { Accepts } from "../domain/shape";

export const readText = (key: string) => localStorage.getItem(key);

export function writeText(key: string, text: string) {
  try {
    localStorage.setItem(key, text);
  } catch (error) {
    throw new Failure("storage", `${key} : ${error}`);
  }
}

/** `null` si rien n’est gardé, ou si `accepts` n’y reconnaît pas ce que l’app écrit. */
export function readStored<T>(key: string, accepts: Accepts): T | null {
  try {
    const stored: unknown = JSON.parse(readText(key) ?? "null");
    return stored !== null && accepts(stored) ? (stored as T) : null;
  } catch {
    return null;
  }
}

export const writeStored = (key: string, value: unknown) => writeText(key, JSON.stringify(value));

/** Les textes gardés sous ces noms, pour les emporter dans une sauvegarde. */
export const storedTexts = (isWanted: (key: string) => boolean): Record<string, string> =>
  Object.fromEntries(
    Object.keys(localStorage)
      .filter(isWanted)
      .map((key) => [key, readText(key) ?? ""]),
  );

/** Un confort, comme la hauteur d’une page : l’app s’en passe quand le stockage est plein. */
export function writeIfPossible(key: string, value: unknown) {
  try {
    writeStored(key, value);
  } catch (error) {
    console.warn(error);
  }
}
