import { invoke } from "@tauri-apps/api/core";

export type ShareOutcome = "shared" | "copied";

export async function copyText(text: string): Promise<void> {
  await navigator.clipboard.writeText(text);
}

export async function shareText(text: string, title: string): Promise<ShareOutcome> {
  if (await invoke<boolean>("plugin:device|share", { text, title })) return "shared";
  await copyText(text);
  return "copied";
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
