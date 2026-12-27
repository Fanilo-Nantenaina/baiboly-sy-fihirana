import { failureOf } from "../../../domain/failure";
import type { Notice, Request } from "../../../web/shared/protocol";
import { chooseBackup, restoreBackup, saveBackup } from "./backup";
import { worker } from "./worker";

type Arguments = Record<string, unknown>;

interface Pending {
  resolve: (value: unknown) => void;
  reject: (error: Error) => void;
}

const pending = new Map<number, Pending>();
let last = 0;

worker.addEventListener("message", ({ data }: MessageEvent<Notice>) => {
  if (!("id" in data)) return;
  const asked = pending.get(data.id);
  pending.delete(data.id);
  if ("error" in data) asked?.reject(failureOf(data.error));
  else asked?.resolve(data.value);
});

function send(request: (id: number) => Request): Promise<unknown> {
  const id = ++last;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    worker.postMessage(request(id));
  });
}

const kept = (replacement: string | null) =>
  send((id) => ({ id, kept: replacement })) as Promise<string>;

/** Ces commandes ouvrent une fenêtre du navigateur : le travailleur n’en a pas. */
const HERE: Record<string, (args: Arguments) => Promise<unknown>> = {
  save_backup: ({ info }) => saveBackup(info, () => kept(null)),
  choose_backup: chooseBackup,
  restore_backup: () => restoreBackup(kept),
};

export const invoke = <T>(command: string, args: Arguments = {}): Promise<T> =>
  (HERE[command]?.(args) ?? send((id) => ({ id, command, args }))) as Promise<T>;
