import type { BackupInfo } from "../../../domain/types";
import { deliver } from "./files";

/** Relue par l’app web seulement : celle d’Android garde ses données dans un autre format. */
interface WebBackup extends BackupInfo {
  format: typeof FORMAT;
  kept: string;
}

const FORMAT = "baiboly-web";
const TYPE = "application/octet-stream";

let chosen: WebBackup | null = null;

export async function saveBackup(info: unknown, kept: () => Promise<string>): Promise<boolean> {
  const backup: WebBackup = { ...(info as BackupInfo), format: FORMAT, kept: await kept() };
  const name = `Baiboly-tahiry-${backup.created}.baiboly`;
  return deliver(new File([JSON.stringify(backup)], name, { type: TYPE }));
}

/** Un navigateur ancien ne dit pas que l’on a renoncé : le retour à la page en tient lieu. */
function pickFile(): Promise<File | null> {
  const input = document.createElement("input");
  input.type = "file";
  return new Promise((resolve) => {
    const answer = () => resolve(input.files?.[0] ?? null);
    input.addEventListener("change", answer);
    input.addEventListener("cancel", answer);
    addEventListener("focus", () => setTimeout(answer, 1500), { once: true });
    input.click();
  });
}

export async function chooseBackup(): Promise<BackupInfo | null> {
  const file = await pickFile();
  if (!file) return null;
  const backup = JSON.parse(await file.text()) as WebBackup;
  if (backup.format !== FORMAT) throw new Error(`Sauvegarde inconnue : ${file.name}`);
  chosen = backup;
  return { created: backup.created, settings: backup.settings };
}

export async function restoreBackup(replace: (kept: string) => Promise<unknown>) {
  if (!chosen) throw new Error("Aucune sauvegarde choisie");
  const { created, settings, kept } = chosen;
  await replace(kept);
  chosen = null;
  return { created, settings };
}
