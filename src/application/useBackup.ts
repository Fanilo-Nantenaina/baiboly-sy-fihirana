import { useState } from "react";
import type { BackupInfo } from "../domain/types";
import { api } from "../infrastructure/api";
import { toInputDate, today } from "./calendar";
import { useRestart } from "./restart";
import { readSettings, writeSettings } from "./settings/storage";
import { useAttempt } from "./useAttempt";

export interface Backup {
  busy: boolean;
  /** Sauvegarde choisie et vérifiée, en attente de confirmation. */
  chosen: BackupInfo | null;
  save: () => void;
  choose: () => void;
  confirm: () => void;
  cancel: () => void;
}

export function useBackup(): Backup {
  const attempt = useAttempt();
  const restart = useRestart();
  const [busy, setBusy] = useState(false);
  const [chosen, setChosen] = useState<BackupInfo | null>(null);

  const run = (action: () => Promise<string | void>, failed: string) => {
    setBusy(true);
    void attempt(action(), failed).finally(() => setBusy(false));
  };

  return {
    busy,
    chosen,
    cancel: () => setChosen(null),
    save: () =>
      run(async () => {
        const info = { created: toInputDate(today()), settings: readSettings() };
        if (await api.saveBackup(info)) return "Voatahiry";
      }, "Tsy voatahiry ny angona."),
    choose: () =>
      run(
        async () => setChosen(await api.chooseBackup()),
        "Tsy tahirin’ity app ity io rakitra io.",
      ),
    confirm: () =>
      run(async () => {
        setChosen(null);
        const { settings } = await api.restoreBackup();
        writeSettings(settings);
        restart();
        return "Tafaverina ny tahiry";
      }, "Tsy tafaverina ny tahiry. Tsy niova ny angonao."),
  };
}
