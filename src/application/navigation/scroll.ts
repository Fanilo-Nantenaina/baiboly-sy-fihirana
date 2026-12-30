import { isList, isText } from "../../domain/shape";
import { readStored, writeIfPossible } from "../../infrastructure/storage";

const STORAGE_KEY = "baiboly.scroll";
const KEPT = 80;
const SAVE_AFTER_MS = 400;

const isPlace = (place: unknown) =>
  isList(place) && isText(place[0]) && typeof place[1] === "number";

const positions = new Map<string, number>(
  readStored(STORAGE_KEY, (kept) => isList(kept) && kept.every(isPlace)),
);
let saving: ReturnType<typeof setTimeout> | undefined;

function save() {
  clearTimeout(saving);
  saving = undefined;
  writeIfPossible(STORAGE_KEY, [...positions].slice(-KEPT));
}

export const scrollAt = (key: string) => positions.get(key) ?? 0;

export function rememberScroll(key: string, top: number) {
  positions.delete(key);
  if (top > 0) positions.set(key, Math.round(top));
  saving ??= setTimeout(save, SAVE_AFTER_MS);
}

if (typeof document !== "undefined") {
  document.addEventListener("visibilitychange", () => document.hidden && saving && save());
}
