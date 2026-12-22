import { useLayoutEffect, useRef } from "react";
import { prefersStillness } from "../../application/appearance/reveal";
import type { Location } from "../../application/navigation/model";
import type { Neighborhood } from "../../application/useNeighbors";

interface NeighborStripProps {
  neighborhood: Neighborhood;
  onSelect: (target: Location, step: -1 | 1) => void;
}

export function NeighborStrip({ neighborhood, onSelect }: NeighborStripProps) {
  const strip = useRef<HTMLElement>(null);
  const settled = useRef<string | null>(null);
  const { title, items } = neighborhood;
  const current = items.findIndex((item) => item.current);
  useLayoutEffect(() => {
    const chip = strip.current?.querySelector<HTMLElement>("[aria-current]");
    const element = strip.current;
    if (!element || !chip) return;
    const glide = settled.current === title && !prefersStillness();
    settled.current = title;
    const left = chip.offsetLeft - (element.clientWidth - chip.offsetWidth) / 2;
    const distance = left - element.scrollLeft;
    if (!glide) {
      element.scrollTo({ left, behavior: "instant" });
      return;
    }
    if (Math.abs(distance) > element.clientWidth) {
      const approach = left - Math.sign(distance) * element.clientWidth;
      element.scrollTo({ left: approach, behavior: "instant" });
    }
    element.scrollTo({ left, behavior: "smooth" });
  }, [title, current]);
  return (
    <nav className="neighbor-strip" aria-label={title} ref={strip}>
      {items.map((item, index) => (
        <button
          key={`${index}-${item.label}`}
          type="button"
          className="neighbor-strip__item"
          aria-label={item.name}
          aria-current={item.current ? "page" : undefined}
          onClick={() => !item.current && onSelect(item.target, index < current ? -1 : 1)}
        >
          {item.label}
        </button>
      ))}
    </nav>
  );
}
