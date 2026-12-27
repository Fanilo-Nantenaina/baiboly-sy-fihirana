/** Garder le site sur l’appareil, et le renouveler. */

const CHECK_MS = 6 * 3600 * 1000;

const service = navigator.serviceWorker as ServiceWorkerContainer | undefined;
let renewed = false;

const RETRY_MS = 15_000;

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
  const first = !service.controller;
  service.addEventListener("controllerchange", () => (renewed = !first || renewed));
  const registration = await register(root);
  let checked = Date.now();
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "visible" || Date.now() - checked < CHECK_MS) return;
    checked = Date.now();
    registration.update().catch(() => {});
  });
  /* Ailleurs, certains navigateurs poseraient la question. */
  if (matchMedia("(display-mode: standalone)").matches) await navigator.storage?.persist?.();
}

let renewing = false;

/** Les textes de cette version ne sont plus en ligne : la page passe à la nouvelle. */
export async function renew(root: string) {
  if (renewing) return;
  renewing = true;
  const registration = await service?.getRegistration(root);
  if (renewed || !registration) return location.reload();
  service!.addEventListener("controllerchange", () => location.reload());
  await registration.update().catch(console.warn);
  renewing = Boolean(registration.installing ?? registration.waiting);
}
