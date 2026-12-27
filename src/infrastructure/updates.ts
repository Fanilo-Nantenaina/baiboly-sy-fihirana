import { Channel, invoke } from "@tauri-apps/api/core";
import { version } from "../../package.json";
import type { Release } from "../domain/release";
import { ON_PHONE } from "./device";

export const APP_VERSION = version;

/** Seul l’APK est publié. */
export const HAS_UPDATES = ON_PHONE;

export const updates = {
  check: () => invoke<Release | null>("check_update"),
  /** `false` si l’on a renoncé en route. */
  download: (onProgress: (received: number) => void) => {
    const progress = new Channel<number>();
    progress.onmessage = onProgress;
    return invoke<boolean>("download_update", { progress });
  },
  stop: () => invoke<void>("stop_update"),
  install: () => invoke<void>("install_update"),
};
