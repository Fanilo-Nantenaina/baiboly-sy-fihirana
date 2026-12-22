import { restore, type Settings } from "./model";

const STORAGE_KEY = "baiboly.settings";

export function readSettings(): string {
  return localStorage.getItem(STORAGE_KEY) ?? "null";
}

export function writeSettings(json: string) {
  localStorage.setItem(STORAGE_KEY, json);
}

export function loadSettings(): Settings {
  try {
    return restore(JSON.parse(readSettings()));
  } catch {
    return restore(null);
  }
}
