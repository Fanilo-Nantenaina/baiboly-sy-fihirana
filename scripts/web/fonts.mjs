/** Ne garde des polices que les lettres du malgache, du français et de l’anglais. */
import subsetFont from "subset-font";

const range = (first, last) =>
  Array.from({ length: last - first + 1 }, (_, i) => String.fromCodePoint(first + i)).join("");

const LETTERS = range(0x20, 0x7e) + range(0xa0, 0xff) + "ŒœỲỳ‘’“”„«»–—…′″→−♪\u202f";

const TABLES_AT = 12;
const TABLE_ENTRY = 16;
/** HarfBuzz écrit un octet nul là où il n’y a plus aucun tracé. */
const NO_OUTLINE = 1;

/** Aucun tracé, pas même celui du caractère absent. */
function isBlank(font) {
  for (let i = 0; i < font.readUInt16BE(4); i++) {
    const entry = TABLES_AT + i * TABLE_ENTRY;
    if (font.toString("latin1", entry, entry + 4) === "glyf")
      return font.readUInt32BE(entry + 12) <= NO_OUTLINE;
  }
  return false;
}

/** `null` s’il ne reste que des espaces : Chrome refuse une police sans tracé. */
export async function slimFont(font) {
  const bare = await subsetFont(font, LETTERS, { targetFormat: "sfnt" });
  return isBlank(bare) ? null : subsetFont(font, LETTERS, { targetFormat: "woff2" });
}
