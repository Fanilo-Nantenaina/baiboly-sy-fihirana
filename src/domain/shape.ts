/** Ce que l’appareil a gardé peut venir d’une version qui l’écrivait autrement : on regarde avant de s’en servir. */

export type Accepts = (stored: unknown) => boolean;

export const isText = (stored: unknown): stored is string => typeof stored === "string";

export const isList = (stored: unknown): stored is unknown[] => Array.isArray(stored);

export const isRecord = (stored: unknown): stored is Record<string, unknown> =>
  typeof stored === "object" && stored !== null && !isList(stored);

/** De même nature que `initial` ; un texte quand rien n’est choisi d’avance. */
export const alike =
  (initial: unknown): Accepts =>
  (stored) =>
    typeof stored === typeof (initial ?? "") && isList(stored) === isList(initial);
