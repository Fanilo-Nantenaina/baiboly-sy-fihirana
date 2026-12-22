import type { HymnSummary } from "./types";

export const PAD_DIGITS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"];

const digitsOf = ({ mark }: HymnSummary) => mark.replace(/[a-z]$/, "");

/** Une page de livre peut porter plusieurs chants. */
export function hymnsTyped(index: HymnSummary[], digits: string): HymnSummary[] {
  return digits ? index.filter((hymn) => digitsOf(hymn) === digits) : [];
}

/** Chiffres qui mènent encore à un chant du recueil. */
export function reachableDigits(index: HymnSummary[], digits: string): Set<string> {
  const next = index.flatMap((hymn) => {
    const text = digitsOf(hymn);
    return text.startsWith(digits) && text.length > digits.length ? [text[digits.length]] : [];
  });
  return new Set(next);
}
