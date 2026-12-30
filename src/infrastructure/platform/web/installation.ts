import { isApple, isInstalled } from "../../../web/shared/phone";
import type { Installation } from "../types";

interface InstallPrompt extends Event {
  prompt(): Promise<void>;
}

/** Retenue par la page, qui l’a reçue avant que l’interface n’arrive : voir `src/web/boot`. */
const held = globalThis as unknown as { installPrompt?: InstallPrompt };

function way(): Installation | null {
  if (isInstalled()) return null;
  if (held.installPrompt) return "prompt";
  return isApple() ? "share-menu" : null;
}

export const installation = {
  /** Safari efface ce qu’un site garde après une semaine sans visite, sauf sur l’écran d’accueil. */
  isFragile: () => isApple() && !isInstalled(),
  follow: (listener: (way: Installation | null) => void): (() => void) => {
    const tell = () => listener(way());
    const settled = () => {
      held.installPrompt = undefined;
      tell();
    };
    tell();
    addEventListener("beforeinstallprompt", tell);
    addEventListener("appinstalled", settled);
    return () => {
      removeEventListener("beforeinstallprompt", tell);
      removeEventListener("appinstalled", settled);
    };
  },
  prompt: () => {
    held.installPrompt?.prompt().catch(console.error);
  },
};
