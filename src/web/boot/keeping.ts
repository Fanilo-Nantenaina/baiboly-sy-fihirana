/** Garder le site sur l’appareil, et le renouveler. */

import { isApple, isInstalled } from "../shared/phone";

const CHECK_MS = 6 * 3600 * 1000;
const RETRY_MS = 15_000;

const service = navigator.serviceWorker as ServiceWorkerContainer | undefined;
/** Le service d’une version suivante a remplacé celui de cette page. */
let renewed = false;

/** Une coupure pendant l’enregistrement ne prive pas l’app du mode hors ligne. */
async function register(root: string): Promise<ServiceWorkerRegistration> {
  for (;;) {
    try {
      return await service!.register(`${root}sw.js`, { updateViaCache: "none" });
    } catch (error) {
      console.warn(error);
      await new Promise((resolve) => setTimeout(resolve, RETRY_MS));
    }
  }
}

export async function keepSite(root: string) {
  if (!service) return;
  let isServed = Boolean(service.controller);
  service.addEventListener("controllerchange", () => {
    renewed = isServed;
    isServed = true;
  });
  const registration = await register(root);
  let checked = Date.now();
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "visible" || Date.now() - checked < CHECK_MS) return;
    checked = Date.now();
    registration.update().catch(() => {});
  });
  /* Ailleurs, certains navigateurs poseraient la question. */
  if (isInstalled() || isApple()) await navigator.storage?.persist?.();
}

const RELOADED_KEY = "baiboly.reloaded";
const AGAIN_MS = 60_000;

/** Une publication incomplète ne fait pas tourner la page en rond. */
function justReloaded(): boolean {
  try {
    const last = Number(sessionStorage.getItem(RELOADED_KEY));
    sessionStorage.setItem(RELOADED_KEY, String(Date.now()));
    return Date.now() - last < AGAIN_MS;
  } catch {
    return false;
  }
}

const WRITING = "dialog[open], input:focus, textarea:focus";
const WAIT_MS = 2_000;

/** Jamais au milieu d’une saisie : elle serait perdue. */
function reload() {
  if (document.querySelector(WRITING)) setTimeout(reload, WAIT_MS);
  else if (!justReloaded()) location.reload();
}

let renewing = false;

/** Les textes de cette version ne sont plus en ligne : la page passe à la nouvelle. */
export async function renew(root: string) {
  if (renewing) return;
  renewing = true;
  const registration = await service?.getRegistration(root);
  if (renewed || !registration) return reload();
  service!.addEventListener("controllerchange", reload);
  await registration.update().catch(console.warn);
  renewing = Boolean(registration.installing ?? registration.waiting);
}
