import { REPOSITORY, VISITS } from "../../domain/visits";

const SITE = "fanilo-nantenaina.github.io";
const KEY = "baiboly.visit";

/** Une visite par jour et par navigateur : GitHub compte les demandes de ce fichier, rien d’autre ne part. */
export async function countVisit() {
  const today = new Date().toDateString();
  if (location.hostname !== SITE || localStorage.getItem(KEY) === today) return;
  await fetch(`https://github.com/${REPOSITORY}/releases/download/${VISITS.tag}/${VISITS.file}`, {
    mode: "no-cors",
    cache: "no-store",
    credentials: "omit",
    referrerPolicy: "no-referrer",
  });
  localStorage.setItem(KEY, today);
}
