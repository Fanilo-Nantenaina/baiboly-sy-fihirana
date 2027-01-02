import { useLayoutEffect, useRef, type ReactNode } from "react";

interface FilterStripProps<T> {
  label: string;
  options: { value: T; content: ReactNode }[];
  value: T;
  onChange: (value: T) => void;
}

/** Filtres défilants dont le repère glisse jusqu’au choix actif. */
export function FilterStrip<T extends string>({
  label,
  options,
  value,
  onChange,
}: FilterStripProps<T>) {
  const strip = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const element = strip.current;
    if (!element) return;
    const place = () => {
      const active = element.querySelector<HTMLElement>("[aria-pressed='true']");
      if (!active) return;
      element.style.setProperty("--thumb-left", `${active.offsetLeft}px`);
      element.style.setProperty("--thumb-width", `${active.offsetWidth}px`);
    };
    place();
    const observer = new ResizeObserver(place);
    for (const child of element.children) observer.observe(child);
    return () => observer.disconnect();
  }, [value, options.length]);
  return (
    <div className="filter-strip" role="group" aria-label={label} ref={strip}>
      <i className="filter-strip__thumb" />
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={(event) => {
            onChange(option.value);
            const { offsetLeft, offsetWidth } = event.currentTarget;
            const box = strip.current!;
            box.scrollTo({ left: offsetLeft - (box.clientWidth - offsetWidth) / 2 });
          }}
        >
          {option.content}
        </button>
      ))}
    </div>
  );
}
