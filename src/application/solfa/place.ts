/** La place de l’auditeur dans une lecture. */
import type { Leg } from "../../domain/solfa/course";
import { momentOf, stepAt } from "../../domain/solfa/performance";

/** Un passage, et le moment où il commence. */
export interface Pass extends Leg {
  start: number;
}

export const ROUNDING = 1e-6;

export function rankAt(passes: Pass[], position: number): number {
  const later = passes.findIndex(({ start }) => start > position + ROUNDING);
  return (later < 0 ? passes.length : later) - 1;
}

/** La même place dans une autre lecture du même chemin : une fin de vers ornée dure plus longtemps. */
export function movedTo(known: Pass[], passes: Pass[], position: number): number {
  const rank = rankAt(known, position);
  const [before, after] = [known[rank], passes.at(rank)];
  if (!position || !after) return 0;
  const own = position - before.start;
  const { at, beat, length } = stepAt(before, own);
  const start = momentOf(after, beat);
  return after.start + start + stepAt(after, start).length * Math.min(1, (own - at) / length);
}
