import { useEffect, useRef } from "react";

/** La suite est demandée avant que le bas de la liste n’arrive à l’écran. */
const AHEAD = "1200px";

interface OnwardProps {
  onNear: () => void;
}

/** Bas d’une liste qui continue. */
export function Onward({ onNear }: OnwardProps) {
  const mark = useRef<HTMLDivElement>(null);
  const near = useRef(onNear);
  near.current = onNear;
  useEffect(() => {
    const element = mark.current;
    if (!element) return;
    const root = element.closest("main");
    const watch = new IntersectionObserver(
      ([{ isIntersecting }]) => isIntersecting && near.current(),
      { root, rootMargin: `0px 0px ${AHEAD} 0px` },
    );
    watch.observe(element);
    return () => watch.disconnect();
  }, []);
  return <div ref={mark} aria-hidden="true" />;
}
