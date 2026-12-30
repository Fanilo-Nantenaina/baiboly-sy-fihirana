import { useState } from "react";
import type { BackupInfo } from "../domain/types";
import { api } from "../infrastructure/api";
import { toInputDate, today } from "./calendar";
import { readChoices, writeChoices } from "./choices";
import { useWords } from "./language/store";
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
  const { backup: words, done, failures } = useWords();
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
        const info = {
          created: toInputDate(today()),
          settings: readSettings(),
          choices: readChoices(),
        };
        if (await api.saveBackup(info)) return done.saved;
      }, words.notSaved),
    choose: () => run(async () => setChosen(await api.chooseBackup()), failures.backup),
    confirm: () =>
      run(async () => {
        setChosen(null);
        const { settings, choices } = await api.restoreBackup();
        writeSettings(settings);
        writeChoices(choices);
        restart();
        return words.restored;
      }, words.notRestored),
  };
}
