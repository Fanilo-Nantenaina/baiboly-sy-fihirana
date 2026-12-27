import { failureOf } from "../domain/failure";
import { added, type Trace } from "../domain/journal";
import { api } from "../infrastructure/api";
import { readStored, writeStored } from "../infrastructure/storage";
import { APP_VERSION } from "./platform";

const KEY = "baiboly.journal";

export const traces = (): Trace[] => readStored<Trace[]>(KEY) ?? [];

export const forget = () => writeStored(KEY, []);

/** Garde la trace d’une panne sur l’appareil ; elle n’en sort que si le lecteur la partage. */
export function report(error: unknown) {
  const { code, message } = failureOf(error);
  console.error(error);
  const trace = { at: new Date().toISOString(), version: APP_VERSION, code, detail: message };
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
