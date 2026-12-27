import { readStored, writeIfPossible } from "../../infrastructure/storage";

const STORAGE_KEY = "baiboly.scroll";
const KEPT = 80;
const SAVE_AFTER_MS = 400;

const positions = new Map<string, number>(readStored<[string, number][]>(STORAGE_KEY) ?? []);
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
