import { Failure } from "../domain/failure";

export const readText = (key: string) => localStorage.getItem(key);

export function writeText(key: string, text: string) {
  try {
    localStorage.setItem(key, text);
  } catch (error) {
    throw new Failure("storage", `${key} : ${error}`);
  }
}

export function readStored<T>(key: string): T | null {
  try {
    return JSON.parse(readText(key) ?? "null") as T | null;
  } catch {
    return null;
  }
}

export const writeStored = (key: string, value: unknown) => writeText(key, JSON.stringify(value));

/** Un confort, comme la hauteur d’une page : l’app s’en passe quand le stockage est plein. */
export function writeIfPossible(key: string, value: unknown) {
  try {
    writeStored(key, value);
  } catch (error) {
    console.warn(error);
  }
}
