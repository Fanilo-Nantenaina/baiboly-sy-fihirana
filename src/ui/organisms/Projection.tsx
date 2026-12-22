import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useBackGuard } from "../../application/navigation/store";
import { slidesOf } from "../../application/projection";
import type { Answer } from "../../domain/types";
import { Button } from "../atoms/Button";
import { Icon } from "../atoms/Icon";

const FONT_RANGE = { min: 16, max: 220 };

interface ProjectionProps {
  answer: Answer;
  onMove: (step: -1 | 1) => void;
  onClose: () => void;
}

function fit(stage: HTMLElement, text: HTMLElement) {
  let { min, max } = FONT_RANGE;
  while (max - min > 1) {
    const size = (min + max) / 2;
    text.style.fontSize = `${size}px`;
    const fits = text.scrollHeight <= stage.clientHeight && text.scrollWidth <= stage.clientWidth;
    if (fits) min = size;
    else max = size;
  }
  text.style.fontSize = `${min}px`;
}

export function Projection({ answer, onMove, onClose }: ProjectionProps) {
  const slides = useMemo(() => slidesOf(answer), [answer]);
  const [index, setIndex] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const text = useRef<HTMLDivElement>(null);
  const slide = slides[Math.min(index, slides.length - 1)];
  useBackGuard(true, onClose);
  useEffect(() => setIndex(0), [slides]);

  useLayoutEffect(() => {
    if (!stage.current || !text.current) return;
    const [area, content] = [stage.current, text.current];
    const observer = new ResizeObserver(() => fit(area, content));
    observer.observe(area);
    fit(area, content);
    return () => observer.disconnect();
  }, [slide]);

  useEffect(() => {
    root.current?.focus();
    root.current?.requestFullscreen?.().catch(() => {});
    const onLeave = () => !document.fullscreenElement && onClose();
    document.addEventListener("fullscreenchange", onLeave);
    return () => {
      document.removeEventListener("fullscreenchange", onLeave);
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    };
  }, []);

  const step = (by: -1 | 1) => {
    if (slides[index + by]) setIndex(index + by);
    else onMove(by);
  };
  const onKey = (key: string) => {
    if (["ArrowRight", "ArrowDown", "PageDown", " "].includes(key)) step(1);
    else if (["ArrowLeft", "ArrowUp", "PageUp"].includes(key)) step(-1);
    else if (key === "Escape") onClose();
  };
  if (!slide) return null;
  return createPortal(
    <div
      ref={root}
      className="projection"
      role="dialog"
      aria-modal="true"
      aria-label="Fampisehoana"
      tabIndex={-1}
      onKeyDown={(event) => onKey(event.key)}
      onClick={(event) => step(event.clientX < innerWidth / 3 ? -1 : 1)}
    >
      <div className="projection__stage" ref={stage}>
        <div
          key={slide.caption}
          className="projection__text"
          data-verse={slide.lines.length > 1}
          ref={text}
          aria-live="polite"
        >
          {slide.lines.map((line, lineIndex) => (
            <p key={lineIndex}>{line}</p>
          ))}
        </div>
      </div>
      <footer className="projection__footer">
        <span>{slide.caption}</span>
        <Button
          variant="ghost"
          aria-label="Akatony"
          onClick={(event) => {
            event.stopPropagation();
            onClose();
          }}
        >
          <Icon name="close" />
        </Button>
      </footer>
    </div>,
    document.body,
  );
}
