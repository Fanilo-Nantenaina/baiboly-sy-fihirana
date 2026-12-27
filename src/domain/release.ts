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

export const megabytes = (bytes: number) => Math.round(bytes / 1_000_000);

/** Part du chemin déjà faite, l’installation comptant pour la fin. */
export const DOWNLOAD_SHARE = 0.92;

export const progressOf = ({ received, size }: Release) =>
  `${megabytes(received)} / ${megabytes(size)} Mo`;

export const isLater = (version: string, than: string) =>
  version.localeCompare(than, undefined, { numeric: true }) > 0;

/** Une nouveauté par ligne, sans le tiret qui la précède sur GitHub. */
export const noteLines = (notes: string) =>
  notes
    .split("\n")
    .map((line) => line.replace(/^\s*[-*]\s+/, "").trim())
    .filter(Boolean);

export interface VersionNotes {
  version: string;
  notes: string[];
}

/** « Litorjia : voamarika… » : un nom, puis ce qui change. */
export function titled(note: string): { title?: string; text: string } {
  const [, title, text] = /^([^:]{2,40})\u00a0: (.+)$/.exec(note) ?? [];
  return title ? { title, text: capitalized(text) } : { text: note };
}
