import { Failure } from "../../../domain/failure";
import type { BackupInfo } from "../../../domain/types";
import { deliver } from "./files";

/** La même écriture que `fihirana-core::backup` : une sauvegarde passe d’un appareil à l’autre. */
interface WebBackup extends BackupInfo {
  format: typeof FORMAT;
  kept: string;
}

const FORMAT = "baiboly-web";
const TYPE = "application/octet-stream";

let chosen: WebBackup | null = null;

const infoOf = ({ created, settings, choices }: WebBackup): BackupInfo => ({
  created,
  settings,
  choices,
});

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

async function read(file: File): Promise<WebBackup> {
  try {
    const backup = JSON.parse(await file.text()) as WebBackup;
    if (backup.format === FORMAT) return backup;
  } catch (error) {
    throw new Failure("backup", String(error));
  }
  throw new Failure("backup", "format inconnu");
}

export async function chooseBackup(): Promise<BackupInfo | null> {
  const file = await pickFile();
  if (!file) return null;
  chosen = await read(file);
  return infoOf(chosen);
}

export async function restoreBackup(replace: (kept: string) => Promise<unknown>) {
  if (!chosen) throw new Failure("backup", "aucune sauvegarde choisie");
  const info = infoOf(chosen);
  await replace(chosen.kept);
  chosen = null;
  return info;
}
