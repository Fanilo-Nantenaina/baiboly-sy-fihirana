import type { Installation } from "../types";

interface InstallPrompt extends Event {
  prompt(): Promise<void>;
}

/** Retenue par la page, qui l’a reçue avant que l’interface n’arrive : voir `src/web/boot`. */
const held = globalThis as unknown as { installPrompt?: InstallPrompt };

const isInstalled = () =>
  matchMedia("(display-mode: standalone)").matches ||
  (navigator as { standalone?: boolean }).standalone === true;

/** Un iPad se présente comme un Mac, mais a un écran tactile. */
const onApple =
  /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

function way(): Installation | null {
  if (isInstalled()) return null;
  if (held.installPrompt) return "prompt";
  return onApple ? "share-menu" : null;
}

export const installation = {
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
