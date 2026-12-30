import { useEffect, useRef } from "react";
import type { Location } from "./model";

const HEADING = ".app__page:not([hidden]) .screen:not([hidden]) h1";

/** Un lecteur d’écran dit la page où l’on arrive, si ce que l’on touchait a disparu avec l’ancienne. */
export function useArrivalFocus(place: Location) {
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const { activeElement: held, body } = document;
    const lost = !held || held === body || held.closest("[hidden]") !== null;
    if (lost) document.querySelector<HTMLElement>(HEADING)?.focus({ preventScroll: true });
  }, [place]);
}
