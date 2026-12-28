import { useWords } from "../../application/language/store";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { prefersStillness } from "../../application/appearance/reveal";

const SETTLED_MS = 90;

interface CarouselProps {
  label: string;
  pages: { id: string; content: ReactNode }[];
  current: number;
  onChange: (index: number) => void;
}

/** Pages que l’on fait glisser du doigt, ou par les points ; la hauteur suit celle que l’on voit. */
export function Carousel({ label, pages, current, onChange }: CarouselProps) {
  const { start } = useWords();
  const track = useRef<HTMLDivElement>(null);
  const settling = useRef(0);
  const [height, setHeight] = useState<number>();

  useEffect(() => {
    const element = track.current;
    const page = element?.children[current];
    if (!element || !page) return;
    const left = current * element.clientWidth;
    if (Math.abs(element.scrollLeft - left) > 1)
      element.scrollTo({ left, behavior: prefersStillness() ? "auto" : "smooth" });
    const follow = new ResizeObserver(() => setHeight((page as HTMLElement).offsetHeight));
    follow.observe(page);
    return () => follow.disconnect();
  }, [current, pages.length]);

  const settle = () => {
    clearTimeout(settling.current);
    settling.current = window.setTimeout(() => {
      const { scrollLeft, clientWidth } = track.current!;
      const reached = clientWidth ? Math.round(scrollLeft / clientWidth) : current;
      if (reached !== current) onChange(reached);
    }, SETTLED_MS);
  };
  useEffect(() => () => clearTimeout(settling.current), []);

  return (
    <div className="carousel" role="group" aria-label={label}>
      <div
        className="carousel__track"
        ref={track}
        style={{ height: height || undefined }}
        onScroll={settle}
      >
        {pages.map(({ id, content }, index) => (
          <div key={id} className="carousel__page" inert={index !== current}>
            {content}
          </div>
        ))}
      </div>
      {pages.length > 1 && (
        <div className="carousel__dots">
          {pages.map(({ id }, index) => (
            <button
              key={id}
              type="button"
              className="carousel__dot"
              aria-label={start.page(index + 1, pages.length)}
              aria-current={index === current ? "step" : undefined}
              onClick={() => onChange(index)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
