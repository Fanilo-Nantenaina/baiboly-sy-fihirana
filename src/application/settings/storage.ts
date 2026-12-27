import { readText, writeText } from "../../infrastructure/storage";
import { restore, type Settings } from "./model";

const STORAGE_KEY = "baiboly.settings";

export const readSettings = () => readText(STORAGE_KEY) ?? "null";

export const writeSettings = (json: string) => writeText(STORAGE_KEY, json);

export function loadSettings(): Settings {
  try {
    return restore(JSON.parse(readSettings()));
  } catch {
    return restore(null);
  }
}
