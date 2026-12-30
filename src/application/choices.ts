import { isRecord, isText } from "../domain/shape";
import { storedTexts, writeText } from "../infrastructure/storage";
import { forgetChosen, KEPT } from "./useKept";
import { WORSHIP_KEY } from "./worship/model";

/** Ce que l’app a déjà dit sur cet appareil n’a pas à suivre le lecteur sur un autre. */
const OF_THE_DEVICE = ["installation.declined", "fragile.told", "version"].map(
  (name) => KEPT + name,
);

const travels = (key: string) =>
  key === WORSHIP_KEY || (key.startsWith(KEPT) && !OF_THE_DEVICE.includes(key));

/** Cultes préparés et choix de page, pour une sauvegarde. */
export const readChoices = () => JSON.stringify(storedTexts(travels));

export function writeChoices(choices = "{}") {
  const chosen: unknown = JSON.parse(choices);
  if (!isRecord(chosen)) return;
  for (const [key, text] of Object.entries(chosen))
    if (travels(key) && isText(text)) writeText(key, text);
  forgetChosen();
}
