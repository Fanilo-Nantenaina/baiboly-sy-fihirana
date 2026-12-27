import type { Arrivals } from "../shared/protocol";

const PATIENCE_MS = 500;
const OFFLINE = "Tsy misy aterineto. Hitohy ho azy rehefa miverina.";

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
  if (shown || stalled) say(stalled ? OFFLINE : `Alaina ny app : ${Math.floor(part * 100)} %`);
}

/** L’app est là ; ses premiers textes, pas encore. */
export function follow({ waiting, stalled }: Arrivals) {
  if (!splash.isConnected || !waiting) return;
  bar.style.transform = "scaleX(1)";
  say(stalled ? OFFLINE : "Alaina ny soratra voalohany…");
}
