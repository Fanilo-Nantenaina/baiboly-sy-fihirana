import type { HymnSummary } from "./types";

export const PAD_DIGITS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"];

export function hymnTyped(index: HymnSummary[], digits: string): HymnSummary | undefined {
  return digits ? index.find((hymn) => hymn.number === Number(digits)) : undefined;
}

/** Chiffres qui mènent encore à un chant du recueil. */
export function reachableDigits(index: HymnSummary[], digits: string): Set<string> {
  const next = index.flatMap(({ number }) => {
    const text = String(number);
    return text.startsWith(digits) && text.length > digits.length ? [text[digits.length]] : [];
  });
  return new Set(next);
}
