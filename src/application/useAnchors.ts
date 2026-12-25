import { useCallback, useEffect, useRef, useState } from "react";

/** Ligne de lecture, au quart haut de l’écran. */
const READING_LINE = "-25% 0px -74% 0px";

/** Parties d’une longue page : celle que l’on lit, et le moyen d’en rejoindre une autre. */
export function useAnchors() {
  const elements = useRef(new Map<number, HTMLElement>());
  const observer = useRef<IntersectionObserver>(null);
  const [current, setCurrent] = useState<number | null>(null);

  const watch = useCallback(() => {
    observer.current ??= new IntersectionObserver(
      (entries) => {
        const read = entries.find(({ isIntersecting }) => isIntersecting)?.target;
        for (const [id, element] of elements.current) if (element === read) setCurrent(id);
      },
      { rootMargin: READING_LINE },
    );
    return observer.current;
  }, []);
  useEffect(
    () => () => {
      observer.current?.disconnect();
      observer.current = null;
    },
    [],
  );

  const place = useCallback((id: number, element: HTMLElement | null) => {
    const former = elements.current.get(id);
    if (former === element) return;
    if (former) observer.current?.unobserve(former);
    if (element) {
      elements.current.set(id, element);
      watch().observe(element);
    } else elements.current.delete(id);
  }, []);
  const reach = useCallback((id: number) => {
    elements.current.get(id)?.scrollIntoView({ block: "start" });
  }, []);
  return { current, place, reach };
}
