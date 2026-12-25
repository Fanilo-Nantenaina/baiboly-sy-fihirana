import { useEffect, useState, type RefObject } from "react";
import { useSettings } from "../settings/store";
import { pinchedScale } from "./pinch";

interface Pinch {
  scale: number;
  distance: number;
  /** Texte sous les doigts, et la part de sa hauteur qu’ils désignent. */
  anchor: Element | null;
  ratio: number;
  y: number;
}

const between = ([a, b]: TouchList) => ({
  distance: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY),
  x: (a.clientX + b.clientX) / 2,
  y: (a.clientY + b.clientY) / 2,
});

/** Deux doigts agrandissent le texte sans perdre la ligne lue ; rend la taille pendant le geste. */
export function usePinch(target: RefObject<HTMLElement | null>): number | null {
  const { settings, update } = useSettings();
  const { scale } = settings.text;
  const [live, setLive] = useState<number | null>(null);

  useEffect(() => {
    const element = target.current;
    if (!element) return;
    let pinch: Pinch | null = null;
    let reached = scale;

    const start = (event: TouchEvent) => {
      if (event.touches.length !== 2) return;
      const { distance, x, y } = between(event.touches);
      const anchor = document.elementFromPoint(x, y)?.closest("p, li, button, article") ?? null;
      const box = anchor?.getBoundingClientRect();
      pinch = { scale, distance, anchor, y, ratio: box ? (y - box.top) / box.height : 0 };
      reached = scale;
    };
    const move = (event: TouchEvent) => {
      if (!pinch || event.touches.length !== 2) return;
      event.preventDefault();
      const next = pinchedScale(pinch.scale, pinch.distance, between(event.touches).distance);
      if (next === reached) return;
      reached = next;
      setLive(next);
      document.documentElement.style.setProperty("--font-scale", String(next));
      const box = pinch.anchor?.getBoundingClientRect();
      if (box) {
        const drift = box.top + pinch.ratio * box.height - pinch.y;
        element.scrollBy({ top: drift, behavior: "instant" });
      }
    };
    const end = () => {
      if (!pinch) return;
      pinch = null;
      setLive(null);
      if (reached !== scale) update({ text: { scale: reached } });
    };

    element.addEventListener("touchstart", start, { passive: true });
    element.addEventListener("touchmove", move, { passive: false });
    element.addEventListener("touchend", end);
    element.addEventListener("touchcancel", end);
    return () => {
      element.removeEventListener("touchstart", start);
      element.removeEventListener("touchmove", move);
      element.removeEventListener("touchend", end);
      element.removeEventListener("touchcancel", end);
    };
  }, [scale, update]);

  return live;
}
