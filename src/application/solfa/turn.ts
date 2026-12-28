let stopLast: (() => void) | undefined;

/** Un seul air à la fois dans toute l’app : en lancer un arrête celui d’un autre écran. */
export function takeTurn(stop: () => void) {
  if (stopLast !== stop) stopLast?.();
  stopLast = stop;
}
