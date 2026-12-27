import { useCallback, useEffect, useRef, useState } from "react";

/** Ligne de lecture, dans le haut de l’écran. */
const READING_LINE = 0.4;

function scrollerOf(element: HTMLElement): HTMLElement | null {
  for (let parent = element.parentElement; parent; parent = parent.parentElement) {
    if (parent.scrollHeight > parent.clientHeight) {
      const { overflowY } = getComputedStyle(parent);
      if (overflowY === "auto" || overflowY === "scroll") return parent;
    }
  }
  return null;
}

/** Parties d’une longue page : celle que l’on lit, et le moyen d’en rejoindre une autre. */
export function useAnchors() {
  const elements = useRef(new Map<number, HTMLElement>());
  const scroller = useRef<HTMLElement | null>(null);
  const frame = useRef(0);
  const [current, setCurrent] = useState<number | null>(null);

  const measure = useCallback(() => {
    frame.current = 0;
    const line = innerHeight * READING_LINE;
    const box = scroller.current;
    // En bas de page, la dernière partie ne peut plus monter jusqu’à la ligne : on la retient quand même.
    const atBottom = !!box && box.scrollTop + box.clientHeight >= box.scrollHeight - 2;
    let read: number | null = null;
    let readTop = -Infinity;
    let last: number | null = null;
    let lastTop = -Infinity;
    for (const [id, element] of elements.current) {
      const { top } = element.getBoundingClientRect();
      if (top <= line && top > readTop) [readTop, read] = [top, id];
      if (top < innerHeight && top > lastTop) [lastTop, last] = [top, id];
    }
    setCurrent(atBottom && last !== null ? last : read);
  }, []);

  const schedule = useCallback(() => {
    frame.current ||= requestAnimationFrame(measure);
  }, [measure]);

  useEffect(() => {
    addEventListener("scroll", schedule, { capture: true, passive: true });
    addEventListener("resize", schedule, { passive: true });
    return () => {
      removeEventListener("scroll", schedule, { capture: true });
      removeEventListener("resize", schedule);
      if (frame.current) cancelAnimationFrame(frame.current);
    };
  }, [schedule]);

  const place = useCallback(
    (id: number, element: HTMLElement | null) => {
      if (element) {
        elements.current.set(id, element);
        scroller.current ??= scrollerOf(element);
      } else elements.current.delete(id);
      schedule();
    },
    [schedule],
  );

  const reach = useCallback((id: number) => {
    elements.current.get(id)?.scrollIntoView({ block: "start" });
  }, []);

  return { current, place, reach };
}
