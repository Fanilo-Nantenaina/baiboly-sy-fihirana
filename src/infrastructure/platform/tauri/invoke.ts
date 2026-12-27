import { invoke as call } from "@tauri-apps/api/core";
import { failureOf } from "../../../domain/failure";

export const invoke = <T>(command: string, args?: Record<string, unknown>): Promise<T> =>
  call<T>(command, args).catch((error: unknown) => Promise.reject(failureOf(error)));
