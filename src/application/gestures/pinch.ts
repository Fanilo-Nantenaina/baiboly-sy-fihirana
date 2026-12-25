import { TEXT_LIMITS } from "../settings/model";

const { min, max, step } = TEXT_LIMITS.scale;

/** Taille obtenue quand l’écart des doigts passe de `from` à `to`. */
export function pinchedScale(scale: number, from: number, to: number): number {
  const wanted = Math.round((scale * to) / Math.max(1, from) / step) * step;
  return Number(Math.min(max, Math.max(min, wanted)).toFixed(2));
}
