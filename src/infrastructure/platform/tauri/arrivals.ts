import type { Arrivals } from "../../../web/shared/protocol";

/** Tous les textes viennent avec l’app. */
export const HAS_ARRIVALS: boolean = false;

export const arrivals = {
  latest: (): Arrivals | null => null,
  follow:
    (_: (state: Arrivals) => void): (() => void) =>
    () => {},
  spare: (_: boolean) => {},
};
