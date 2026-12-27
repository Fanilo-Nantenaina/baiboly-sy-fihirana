import { invoke } from "@tauri-apps/api/core";
import type { ReminderHours } from "../domain/types";

export type ShareOutcome = "shared" | "copied";

export async function copyText(text: string): Promise<void> {
  await navigator.clipboard.writeText(text);
}

export async function shareText(text: string, title: string): Promise<ShareOutcome> {
  if (await invoke<boolean>("plugin:device|share", { text, title })) return "shared";
  await copyText(text);
  return "copied";
}

/** Envoie un PNG en base64, ou l’enregistre là où rien ne partage ; `false` si l’on renonce. */
export function shareImage(image: string, name: string): Promise<boolean> {
  return invoke<boolean>("plugin:device|share_image", { image, name });
}

export const ON_PHONE = /Android/.test(navigator.userAgent);

export const HAS_REMINDERS = ON_PHONE;

/** Ailleurs, une image partagée s’enregistre. */
export const HAS_SHARE_SHEET = ON_PHONE;

export function setReminders(hours: ReminderHours): void {
  invoke("plugin:device|set_reminders", { ...hours }).catch(console.error);
}

export function allowNotifications(): Promise<boolean> {
  return invoke<boolean>("plugin:device|allow_notifications");
}

export function keepAwake(enabled: boolean): void {
  invoke("plugin:device|keep_awake", { enabled }).catch(() => {});
}

export interface SystemBars {
  dark: boolean;
  followSystem: boolean;
  background: string;
}

export function styleSystemBars(bars: SystemBars): void {
  invoke("plugin:device|system_bars", { ...bars }).catch(() => {});
}

/** Page demandée par le widget qui a ouvert l’app, donnée une seule fois. */
export function takeDestination(): Promise<string | null> {
  return invoke<string | null>("plugin:device|take_destination").catch(() => null);
}
