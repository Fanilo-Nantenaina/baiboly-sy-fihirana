import { useState } from "react";
import type { BackupInfo } from "../domain/types";
import { api } from "../infrastructure/api";
import { toInputDate, today } from "./calendar";
import { useRestart } from "./restart";
import { readSettings, writeSettings } from "./settings/storage";
import { useToast } from "./toast";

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
  const notify = useToast();
  const restart = useRestart();
  const [busy, setBusy] = useState(false);
  const [chosen, setChosen] = useState<BackupInfo | null>(null);

  const attempt = async (action: () => Promise<void>, failure: string) => {
    setBusy(true);
    try {
      await action();
    } catch (error) {
      console.error(error);
      notify(failure);
    } finally {
      setBusy(false);
    }
  };

  return {
    busy,
    chosen,
    cancel: () => setChosen(null),
    save: () =>
      attempt(async () => {
        const info = { created: toInputDate(today()), settings: readSettings() };
        if (await api.saveBackup(info)) notify("Voatahiry");
      }, "Tsy voatahiry ny angona."),
    choose: () =>
      attempt(
        async () => setChosen(await api.chooseBackup()),
        "Tsy tahirin’ity app ity io rakitra io.",
      ),
    confirm: () =>
      attempt(async () => {
        setChosen(null);
        const { settings } = await api.restoreBackup();
        writeSettings(settings);
        restart();
        notify("Tafaverina ny tahiry");
      }, "Tsy tafaverina ny tahiry. Tsy niova ny angonao."),
  };
}
