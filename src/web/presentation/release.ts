import { isList, isRecord } from "../../domain/shape";

const REPOSITORY = "Fanilo-Nantenaina/baiboly-sy-fihirana";

export const CODE = `https://github.com/${REPOSITORY}`;
/** Où l’app Android se trouve toujours, même quand la dernière version n’a pas pu être lue. */
export const LATEST = `${CODE}/releases/latest`;
export const LATEST_ANSWER = `https://api.github.com/repos/${REPOSITORY}/releases/latest`;

export interface Published {
  version: string;
  address: string;
}

/** L’app Android de la réponse de GitHub, une fois entièrement reçue par lui. */
export function publishedApp(answer: unknown): Published | null {
  if (!isRecord(answer) || typeof answer.tag_name !== "string" || !isList(answer.assets))
    return null;
  const version = /^v(\d+\.\d+\.\d+)$/.exec(answer.tag_name)?.[1];
  const file = answer.assets.filter(isRecord).find(({ name, state }) => {
    return state === "uploaded" && typeof name === "string" && name.endsWith(".apk");
  });
  const address = file?.browser_download_url;
  if (!version || typeof address !== "string" || !address.startsWith(`${CODE}/releases/`))
    return null;
  return { version, address };
}
