import type { ReminderHours } from "../../../domain/types";
import type { ShareOutcome, SystemBars } from "../types";
import { mixColors } from "./colors";
import { abandoned, deliver } from "./files";

export async function copyText(text: string): Promise<void> {
  await navigator.clipboard.writeText(text);
}

export async function shareText(text: string, title: string): Promise<ShareOutcome> {
  if (HAS_SHARE_SHEET) {
    try {
      await navigator.share({ text, title });
      return "shared";
    } catch (error) {
      if (abandoned(error)) return "shared";
    }
  }
  await copyText(text);
  return "copied";
}

export async function shareImage(image: string, name: string): Promise<boolean> {
  const bytes = Uint8Array.from(atob(image), (char) => char.charCodeAt(0));
  return deliver(new File([bytes], name, { type: "image/png" }));
}

export const ON_PHONE = matchMedia("(pointer: coarse)").matches;

/** Rappeler quelque chose sans être ouverte demanderait un serveur. */
export const HAS_REMINDERS: boolean = false;

export const HAS_SHARE_SHEET: boolean = ON_PHONE && "share" in navigator;

export function setReminders(_: ReminderHours): void {}

export function allowNotifications(): Promise<boolean> {
  return Promise.resolve(false);
}

let awake = false;
let lock: Promise<WakeLockSentinel> | undefined;

/** Le navigateur reprend le verrou dès que la page disparaît : il se redemande au retour. */
function holdAwake() {
  if (!awake || document.visibilityState !== "visible") return;
  lock = navigator.wakeLock?.request("screen");
  lock?.catch(() => {});
}
document.addEventListener("visibilitychange", holdAwake);

export function keepAwake(enabled: boolean): void {
  awake = enabled;
  if (enabled) return holdAwake();
  lock?.then((held) => held.release()).catch(() => {});
  lock = undefined;
}

export function styleSystemBars({ background }: SystemBars): void {
  mixColors();
  document.querySelector<HTMLMetaElement>("meta[name=theme-color]")!.content = background;
}

export function takeDestination(): Promise<string | null> {
  return Promise.resolve(null);
}
