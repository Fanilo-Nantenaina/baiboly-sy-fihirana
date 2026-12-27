/** Téléchargements faits pour les connexions qui traînent, tombent ou mentent. */

const STALL_MS = 20_000;
const FIRST_PAUSE_MS = 700;
const LONGEST_PAUSE_MS = 30_000;
const PARTIAL = 206;
const NOT_FOUND = 404;

/** Le fichier n’est plus en ligne : le site a changé depuis. */
export class Gone extends Error {}

/** La réponse vient d’ailleurs : page de connexion d’un cybercafé, message d’erreur d’un opérateur. */
class Foreign extends Error {}

export interface File {
  /** Le nom finit par l’empreinte du contenu : `nom.empreinte.ext`. */
  url: string;
  size: number;
}

export interface Reception {
  /** Octets reçus jusqu’ici. */
  onProgress?: (received: number) => void;
  /** Vrai quand plus rien n’arrive malgré plusieurs essais, faux dès que ça repart. */
  onStall?: (stalled: boolean) => void;
  signal?: AbortSignal;
}

/** Ce qui est déjà arrivé, gardé d’une tentative à l’autre. */
export class Arrival {
  readonly file: File;
  readonly bytes: Uint8Array<ArrayBuffer>;
  received = 0;

  constructor(file: File) {
    this.file = file;
    this.bytes = new Uint8Array(file.size);
  }

  append(chunk: Uint8Array) {
    if (this.received + chunk.length > this.file.size) throw new Foreign();
    this.bytes.set(chunk, this.received);
    this.received += chunk.length;
  }
}

async function isGenuine({ file, bytes }: Arrival): Promise<boolean> {
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  const hex = Array.from(digest, (byte) => byte.toString(16).padStart(2, "0")).join("");
  const mark = file.url.split(".").at(-2)!;
  return hex.startsWith(mark);
}

async function receive(arrival: Arrival, { onProgress, onStall, signal }: Reception) {
  const abandon = new AbortController();
  const stop = () => abandon.abort();
  signal?.addEventListener("abort", stop);
  let patience = setTimeout(stop, STALL_MS);
  try {
    const headers: HeadersInit = arrival.received ? { Range: `bytes=${arrival.received}-` } : {};
    const response = await fetch(arrival.file.url, { headers, signal: abandon.signal });
    if (response.status === NOT_FOUND) throw new Gone(arrival.file.url);
    if (!response.ok || !response.body) throw new Foreign();
    if (response.status !== PARTIAL) arrival.received = 0;
    const reader = response.body.getReader();
    for (;;) {
      const { done, value } = await reader.read();
      if (done || abandon.signal.aborted) return;
      clearTimeout(patience);
      patience = setTimeout(stop, STALL_MS);
      arrival.append(value);
      onStall?.(false);
      onProgress?.(arrival.received);
    }
  } finally {
    clearTimeout(patience);
    signal?.removeEventListener("abort", stop);
  }
}

/** Le retour du réseau écourte l’attente. */
function pause(failures: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    const wake = () => {
      clearTimeout(timer);
      removeEventListener("online", wake);
      signal?.removeEventListener("abort", wake);
      resolve();
    };
    const timer = setTimeout(wake, Math.min(FIRST_PAUSE_MS * 2 ** failures, LONGEST_PAUSE_MS));
    addEventListener("online", wake);
    signal?.addEventListener("abort", wake);
  });
}

/** Insiste jusqu’au bout, en reprenant là où la connexion est tombée ; faux si l’on a renoncé. */
export async function complete(arrival: Arrival, reception: Reception = {}): Promise<boolean> {
  const { onStall, signal } = reception;
  for (let failures = 0; !signal?.aborted;) {
    const before = arrival.received;
    try {
      if (arrival.received < arrival.file.size) await receive(arrival, reception);
      if (arrival.received === arrival.file.size && (await isGenuine(arrival))) return true;
    } catch (error) {
      if (error instanceof Gone) throw error;
      if (error instanceof Foreign) arrival.received = 0;
    }
    if (arrival.received === arrival.file.size) arrival.received = 0;
    if (signal?.aborted) return false;
    failures = arrival.received > before ? 0 : failures + 1;
    if (failures > 1 || !navigator.onLine) onStall?.(true);
    await pause(failures, signal);
  }
  return false;
}
