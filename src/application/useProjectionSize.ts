import { useLayoutEffect, useRef, useState } from "react";
import { commonSize, type Slide } from "./projection";

const RANGE = { min: 18, max: 200 };
/** Au-delà, un échantillon suffit à trouver le corps commun d’un long chapitre. */
const SAMPLE = 16;

function fitting(stage: HTMLElement, text: HTMLElement): number {
  let { min, max } = RANGE;
  while (max - min > 1) {
    const size = (min + max) / 2;
    text.style.fontSize = `${size}px`;
    const fits = text.scrollHeight <= stage.clientHeight && text.scrollWidth <= stage.clientWidth;
    if (fits) min = size;
    else max = size;
  }
  return min;
}

function sampled(slides: Slide[]): Slide[] {
  const step = Math.ceil(slides.length / SAMPLE);
  return slides.filter((_, index) => index % step === 0);
}

/** Corps du texte projeté, mesuré sur une copie invisible de chaque diapositive. */
export function useProjectionSize(slides: Slide[], slide: Slide | undefined) {
  const stage = useRef<HTMLDivElement>(null);
  const ruler = useRef<HTMLDivElement>(null);
  const [common, setCommon] = useState(0);
  const [size, setSize] = useState<number>(RANGE.min);

  const measure = ({ lines }: Slide) => {
    const [area, text] = [stage.current, ruler.current];
    if (!area || !text) return RANGE.min;
    text.dataset.verse = String(lines.length > 1);
    text.replaceChildren(
      ...lines.map((line) => Object.assign(document.createElement("p"), { textContent: line })),
    );
    return fitting(area, text);
  };

  useLayoutEffect(() => {
    if (!stage.current || slides.length === 0) return;
    const observer = new ResizeObserver(() => setCommon(commonSize(sampled(slides).map(measure))));
    observer.observe(stage.current);
    return () => observer.disconnect();
  }, [slides]);

  useLayoutEffect(() => {
    if (slide && common > 0) setSize(Math.min(common, measure(slide)));
  }, [slide, common]);

  return { stage, ruler, size, ready: common > 0 };
}
