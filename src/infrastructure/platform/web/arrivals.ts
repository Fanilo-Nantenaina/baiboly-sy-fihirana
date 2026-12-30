import type { Arrivals, Notice, Request } from "../../../web/shared/protocol";
import { THRIFTY_KEY } from "../../../web/shared/site";
import { writeIfPossible } from "../../storage";
import { worker } from "./worker";

/** Les textes arrivent un à un, après l’app. */
export const HAS_ARRIVALS: boolean = true;

const listeners = new Set<(state: Arrivals) => void>();
let latest: Arrivals | null = null;

worker.addEventListener("message", ({ data }: MessageEvent<Notice>) => {
  if (!("arrivals" in data)) return;
  latest = data.arrivals;
  for (const listener of listeners) listener(latest);
});

export const arrivals = {
  latest: (): Arrivals | null => latest,
  follow: (listener: (state: Arrivals) => void): (() => void) => {
    listeners.add(listener);
    if (latest) listener(latest);
    return () => listeners.delete(listener);
  },
  spare: (thrifty: boolean) => {
    writeIfPossible(THRIFTY_KEY, thrifty);
    worker.postMessage({ thrifty } satisfies Request);
  },
};
