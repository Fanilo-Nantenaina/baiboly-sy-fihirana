import { useWords } from "../../application/language/store";
import { useEffect, useLayoutEffect, useRef } from "react";
import { prefersStillness } from "../../application/appearance/reveal";
import type { Location } from "../../application/navigation/model";
import type { Neighborhood } from "../../application/useNeighbors";
import { Button } from "../atoms/Button";
import { Icon } from "../atoms/Icon";

interface NeighborStripProps {
  /** Flèches fixes de part et d’autre, pour une liste parcourue dans l’ordre. */
  arrows?: boolean;
  neighborhood: Neighborhood;
  onSelect: (target: Location, step: -1 | 1) => void;
}

/** Défilement qui met l’élément ouvert au milieu de la bande. */
const centered = (strip: HTMLElement, chip: HTMLElement) =>
  chip.offsetLeft - (strip.clientWidth - chip.offsetWidth) / 2;

export function NeighborStrip({ neighborhood, arrows = false, onSelect }: NeighborStripProps) {
  const { actions } = useWords();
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
    const left = centered(element, chip);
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
  useEffect(() => {
    const element = strip.current;
    const chip = element?.querySelector<HTMLElement>("[aria-current]");
    if (!element || !chip) return;
    let width = chip.offsetWidth;
    const observer = new ResizeObserver(() => {
      if (chip.offsetWidth === width) return;
      width = chip.offsetWidth;
      element.scrollTo({ left: centered(element, chip), behavior: "instant" });
    });
    observer.observe(chip);
    return () => observer.disconnect();
  }, [title, current]);
  const chips = (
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
  if (!arrows) return chips;
  const arrow = (step: -1 | 1) => {
    const item = items[current + step];
    return (
      <Button
        variant="ghost"
        disabled={!item}
        aria-label={[step < 0 ? actions.previous : actions.next, item?.name]
          .filter(Boolean)
          .join(" · ")}
        onClick={() => onSelect(item.target, step)}
      >
        <Icon name={step < 0 ? "back" : "forward"} />
      </Button>
    );
  };
  return (
    <div className="neighbor-walk">
      {arrow(-1)}
      {chips}
      {arrow(1)}
    </div>
  );
}
