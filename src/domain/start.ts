import { isLater } from "./release";

/** Ce que l’app dit en s’ouvrant, une page après l’autre. */
export type StartPage = "church" | "tour" | "news" | "update";

/** Ce qui a déjà été dit sur cet appareil. */
export interface Told {
  /** Version dont on connaît les nouveautés ; absente la toute première fois. */
  version?: string;
  church?: boolean;
  /** Dernière mise à jour annoncée. */
  update?: string;
}

export function startPages(told: Told, version: string, update?: string): StartPage[] {
  const pages: StartPage[] = [];
  if (!told.church) pages.push("church");
  if (told.version === undefined) pages.push("tour");
  else if (isLater(version, told.version)) pages.push("news");
  if (update !== undefined && update !== told.update) pages.push("update");
  return pages;
}
