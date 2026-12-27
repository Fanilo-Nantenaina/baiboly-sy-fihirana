/** Plusieurs fichiers dans un seul : une ligne de JSON qui les décrit, puis leurs contenus à la suite. */

export interface PackedFile {
  /** Chemin à partir de la racine du site. */
  path: string;
  type: string;
  size: number;
}

export type Files = Map<string, { type: string; bytes: Uint8Array<ArrayBuffer> }>;

const NEW_LINE = 10;

export function unpack(pack: Uint8Array<ArrayBuffer>): Files {
  const end = pack.indexOf(NEW_LINE);
  const listed = JSON.parse(new TextDecoder().decode(pack.subarray(0, end))) as PackedFile[];
  const files: Files = new Map();
  let at = end + 1;
  for (const { path, type, size } of listed) {
    files.set(path, { type, bytes: pack.slice(at, at + size) });
    at += size;
  }
  return files;
}
