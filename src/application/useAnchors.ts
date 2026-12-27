import { useCallback, useEffect, useRef, useState } from "react";
import { sectionRead } from "../domain/anchors";

/** Un doigt qui tremble ne quitte pas la partie choisie. */
const STEADY = 24;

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
  /** Où mène le raccourci choisi, et ce qui en sépare : sa partie reste marquée tant que l’on s’en approche. */
  const chosen = useRef<{ at: number; away: number } | null>(null);
  const [current, setCurrent] = useState<number | null>(null);

  const measure = useCallback(() => {
    frame.current = 0;
    const box = scroller.current;
    if (box && chosen.current) {
      const away = Math.abs(box.scrollTop - chosen.current.at);
      if (away <= Math.max(chosen.current.away, STEADY)) {
        chosen.current.away = away;
        return;
      }
      chosen.current = null;
    }
    const placed = [...elements.current].map(([id, element]) => ({
      id,
      top: element.getBoundingClientRect().top,
    }));
    const atBottom = !!box && box.scrollTop + box.clientHeight >= box.scrollHeight - 2;
    setCurrent(sectionRead(placed, innerHeight, atBottom));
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
    const element = elements.current.get(id);
    const box = scroller.current;
    if (!element) return;
    if (box) {
      const start =
        box.scrollTop + element.getBoundingClientRect().top - box.getBoundingClientRect().top;
      const at = Math.min(start, box.scrollHeight - box.clientHeight);
      chosen.current = { at, away: Math.abs(box.scrollTop - at) };
    }
    element.scrollIntoView({ block: "start" });
    setCurrent(id);
  }, []);

  return { current, place, reach };
}
