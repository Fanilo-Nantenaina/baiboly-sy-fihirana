import { useEffect, type RefObject } from "react";

const MOVED = 10;
const EDGE = 72;

/** Les barres se font petites tant que l’on avance dans sa lecture. */
const shrink = (small: boolean) => {
  const { dataset } = document.documentElement;
  if (small) dataset.chrome = "small";
  else delete dataset.chrome;
};

export const restoreChrome = () => shrink(false);

/** Descendre laisse la place au texte ; remonter, ou arriver au bout, rend les barres. */
export function useQuietChrome(page: RefObject<HTMLElement | null>, reading: boolean) {
  useEffect(() => {
    const element = page.current;
    if (!element || !reading) return;
    let last = element.scrollTop;
    const follow = () => {
      const { scrollTop, scrollHeight, clientHeight } = element;
      const atEdge = scrollTop < EDGE || scrollTop + clientHeight > scrollHeight - EDGE;
      if (!atEdge && Math.abs(scrollTop - last) < MOVED) return;
      shrink(!atEdge && scrollTop > last);
      last = scrollTop;
    };
    element.addEventListener("scroll", follow, { passive: true });
    return () => {
      element.removeEventListener("scroll", follow);
      restoreChrome();
    };
  }, [reading]);
}
