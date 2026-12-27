import { createContext, useContext, useLayoutEffect, type RefObject } from "react";
import type { Tab } from "./model";
import { rememberScroll, scrollAt } from "./scroll";

/** Le contenu arrive après la page : on l’attend ce temps-là pour retrouver sa place. */
const PATIENCE_MS = 4000;
/** Sans changement pendant ce temps, la page est complète. */
const CALM_MS = 350;

export const TabScope = createContext<Tab>("ask");

/** Rend à la page la place où on l’a laissée, même après une fermeture de l’app. */
export function useScrollMemory(page: RefObject<HTMLElement | null>, name: string) {
  const key = `${useContext(TabScope)} ${name}`;
  useLayoutEffect(() => {
    const element = page.current;
    if (!element) return;
    const target = scrollAt(key);
    let waiting = true;
    let calm: ReturnType<typeof setTimeout> | undefined;
    const settle = () => {
      waiting = false;
      arrivals.disconnect();
      clearTimeout(patience);
      clearTimeout(calm);
    };
    const reach = () => {
      element.scrollTo({ top: target, behavior: "instant" });
      clearTimeout(calm);
      if (Math.abs(element.scrollTop - target) <= 1) calm = setTimeout(settle, CALM_MS);
    };
    const remember = () => {
      if (!waiting && element.clientHeight > 0) rememberScroll(key, element.scrollTop);
    };
    const arrivals = new MutationObserver(reach);
    const patience = setTimeout(settle, PATIENCE_MS);
    arrivals.observe(element, { childList: true, subtree: true });
    reach();
    const byHand = ["pointerdown", "wheel", "keydown"];
    element.addEventListener("scroll", remember, { passive: true });
    for (const gesture of byHand) element.addEventListener(gesture, settle, { passive: true });
    return () => {
      settle();
      element.removeEventListener("scroll", remember);
      for (const gesture of byHand) element.removeEventListener(gesture, settle);
    };
  }, [key]);
}
