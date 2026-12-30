import { useEffect, useState } from "react";
import { arrivals, HAS_ARRIVALS, type Arrivals } from "../infrastructure/arrivals";

/** Vrai : seulement les textes que le lecteur ouvre ; faux : tous, d’avance. */
export const spareData = (thrifty: boolean) => arrivals.spare(thrifty);

/** Où en sont les textes ; rien tant que tout est sur place. */
export function useArrivals(): Arrivals | null {
  const [state, setState] = useState(arrivals.latest);
  useEffect(() => arrivals.follow(setState), []);
  return state;
}

export const isComplete = ({ arrived, total }: Arrivals) => total > 0 && arrived >= total;

/** Tous les textes sont sur place. */
export function useAllArrived(): boolean {
  const [all, setAll] = useState(() => {
    const known = arrivals.latest();
    return known ? isComplete(known) : !HAS_ARRIVALS;
  });
  useEffect(() => arrivals.follow((state) => setAll(isComplete(state))), []);
  return all;
}
