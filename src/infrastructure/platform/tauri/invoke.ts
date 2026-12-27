import { invoke as call } from "@tauri-apps/api/core";

export const invoke = <T>(command: string, args?: Record<string, unknown>): Promise<T> =>
  call<T>(command, args);
