import { failureOf, originOf } from "../domain/failure";
import { added, type Trace } from "../domain/journal";
import { isList, isRecord } from "../domain/shape";
import { api } from "../infrastructure/api";
import { readStored, writeStored } from "../infrastructure/storage";
import { APP_VERSION } from "./platform";

const KEY = "baiboly.journal";

export const traces = (): Trace[] =>
  readStored(KEY, (kept) => isList(kept) && kept.every(isRecord)) ?? [];

export const forget = () => writeStored(KEY, []);

/**
 * Garde la trace d’une panne sur l’appareil ; elle n’en sort que si le lecteur la partage.
 * `pieces` dit quels morceaux de l’interface se dessinaient.
 */
export function report(error: unknown, pieces = "") {
  const failure = failureOf(error);
  console.error(error);
  const detail = [failure.message, ...originOf(failure), pieces.trim()].filter(Boolean).join("\n");
  const trace = { at: new Date().toISOString(), version: APP_VERSION, code: failure.code, detail };
  try {
    writeStored(KEY, added(traces(), trace));
  } catch (full) {
    console.error(full);
  }
}

/** Le moteur s’arrête net sur une panne : il l’a écrite avant, on la lit à l’ouverture suivante. */
export async function reportLastCrash() {
  const crash = await api.lastCrash();
  if (crash) report(new Error(crash));
}
