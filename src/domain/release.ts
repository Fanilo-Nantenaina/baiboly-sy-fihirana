import { LANGUAGES, type Language } from "./language";
import { capitalized } from "./text";

/** Version plus récente que celle-ci. */
export interface Release {
  version: string;
  notes: string;
  size: number;
  /** Octets déjà reçus. */
  received: number;
  /** Reçue en entier et vérifiée : il ne reste qu’à l’installer. */
  ready: boolean;
}

/** Part du chemin déjà faite, l’installation comptant pour la fin. */
export const DOWNLOAD_SHARE = 0.92;

export const isLater = (version: string, than: string) =>
  version.localeCompare(than, undefined, { numeric: true }) > 0;

/** Une nouveauté par ligne, sans le tiret qui la précède sur GitHub. */
const plainLines = (notes: string) =>
  notes
    .split("\n")
    .map((line) => line.replace(/^\s*[-*]\s+/, "").trim())
    .filter(Boolean);

/**
 * Nouveautés publiées, dans la langue voulue. Le malgache vient en tête ; les autres suivent, chacune
 * sous son nom.
 */
export function noteLines(notes: string, language: Language): string[] {
  const written: Partial<Record<Language, string[]>> = {};
  let current = LANGUAGES[0].id as Language;
  for (const line of plainLines(notes)) {
    const named = LANGUAGES.find(({ name }) => name === line);
    if (named) current = named.id;
    else (written[current] ??= []).push(line);
  }
  return written[language] ?? written.mg ?? [];
}

export interface VersionNotes {
  version: string;
  notes: string[];
}

/** « Litorjia : voamarika… » : un nom, puis ce qui change. */
export function titled(note: string): { title?: string; text: string } {
  const [, title, text] = /^([^:]{2,40}?)\u00a0?: (.+)$/.exec(note) ?? [];
  return title ? { title, text: capitalized(text) } : { text: note };
}
