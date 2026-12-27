/** Ne garde des polices que les lettres du malgache, du français et de l’anglais. */
import subsetFont from "subset-font";

const range = (first, last) =>
  Array.from({ length: last - first + 1 }, (_, i) => String.fromCodePoint(first + i)).join("");

const LETTERS = range(0x20, 0x7e) + range(0xa0, 0xff) + "ŒœỲỳ‘’“”„«»–—…′″→−♪\u202f";

export const slimFont = (font) => subsetFont(font, LETTERS, { targetFormat: "woff2" });
