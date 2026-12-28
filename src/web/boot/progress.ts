import type { Arrivals } from "../shared/protocol";
import { words } from "./words";

const PATIENCE_MS = 500;

const splash = document.querySelector<HTMLElement>(".splash")!;
const message = splash.querySelector<HTMLElement>(".splash__message")!;
const bar = splash.querySelector<HTMLElement>(".splash__bar")!;

export function say(text: string) {
  splash.dataset.busy = "true";
  message.textContent = text;
}

let shown = false;
setTimeout(() => (shown = true), PATIENCE_MS);

/** Une ouverture rapide ne montre que l’icône. */
export function showProgress(part: number, stalled: boolean) {
  bar.style.transform = `scaleX(${part})`;
  if (shown || stalled) say(stalled ? words.offline : words.coming(Math.floor(part * 100)));
}

/** L’app est là ; ses premiers textes, pas encore. */
export function follow({ waiting, stalled }: Arrivals) {
  if (!splash.isConnected || !waiting) return;
  bar.style.transform = "scaleX(1)";
  say(stalled ? words.offline : words.firstTexts);
}
