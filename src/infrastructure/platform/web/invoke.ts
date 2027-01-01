import { Failure, failureOf } from "../../../domain/failure";
import type { Notice, Request } from "../../../web/shared/protocol";
import type { CalendarDate } from "../../../domain/types";
import { chooseBackup, restoreBackup, saveBackup } from "./backup";
import { latestDevotion } from "./devotion";
import { dead, worker } from "./worker";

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

/** Un travailleur qui n’a pas démarré ne répondra jamais. */
let gone: Failure | null = null;

dead.catch((error: unknown) => {
  gone = failureOf(error);
  for (const { reject } of pending.values()) reject(gone);
  pending.clear();
});

function send(request: (id: number) => Request): Promise<unknown> {
  if (gone) return Promise.reject(gone);
  const id = ++last;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    worker.postMessage(request(id));
  });
}

const kept = (replacement: string | null) =>
  send((id) => ({ id, kept: replacement })) as Promise<string>;

/** Ce que le travailleur ne peut pas faire : ouvrir une fenêtre du navigateur, lire le HTML d’un titre. */
const HERE: Record<string, (args: Arguments) => Promise<unknown>> = {
  save_backup: ({ info }) => saveBackup(info, () => kept(null)),
  choose_backup: chooseBackup,
  restore_backup: () => restoreBackup(kept),
  latest_devotion: ({ today }) => latestDevotion(today as CalendarDate),
};

export const invoke = <T>(command: string, args: Arguments = {}): Promise<T> =>
  (HERE[command]?.(args) ?? send((id) => ({ id, command, args }))) as Promise<T>;
