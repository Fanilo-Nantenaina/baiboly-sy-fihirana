import { CONTENT_LANGUAGE } from "../../domain/language";
import { useWords } from "../../application/language/store";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useChurch } from "../../application/church/store";
import { useBackGuard } from "../../application/navigation/store";
import { slideshowsOf } from "../../application/projection";
import { useProjectionSize } from "../../application/useProjectionSize";
import type { Answer } from "../../domain/types";
import { Button } from "../atoms/Button";
import { Icon } from "../atoms/Icon";

interface ProjectionProps {
  answer: Answer;
  onMove: (step: -1 | 1) => void;
  onClose: () => void;
}

const FORWARD = ["ArrowRight", "ArrowDown", "PageDown", " "];
const BACKWARD = ["ArrowLeft", "ArrowUp", "PageUp"];

/** Texte en grand : le repère à gauche, les lignes toujours au même endroit et au même corps. */
export function Projection({ answer, onMove, onClose }: ProjectionProps) {
  const words = useWords();
  const { profiles } = useChurch();
  const shows = useMemo(
    () => slideshowsOf(answer, words.hymns.refrain, profiles),
    [answer, profiles, words],
  );
  const slides = useMemo(() => shows.flatMap(({ slides }) => slides), [shows]);
  const [index, setIndex] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const slide = slides[Math.min(index, slides.length - 1)];
  const show = shows.find(({ slides }) => slides.includes(slide));
  const { stage, ruler, size, ready } = useProjectionSize(slides, slide);
  useBackGuard(true, onClose);
  useEffect(() => setIndex(0), [slides]);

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
    if (FORWARD.includes(key)) step(1);
    else if (BACKWARD.includes(key)) step(-1);
    else if (key === "Escape") onClose();
  };
  if (!slide || !show) return null;
  const { number, label, lines } = slide;
  return createPortal(
    <div
      ref={root}
      className="projection"
      role="dialog"
      aria-modal="true"
      aria-label={words.reader.projection}
      tabIndex={-1}
      data-labelled={!number}
      onKeyDown={(event) => onKey(event.key)}
      onClick={(event) => step(event.clientX < innerWidth / 3 ? -1 : 1)}
    >
      <header className="projection__title">
        {show.name} <strong>{show.mark}</strong>
      </header>
      <span className="projection__number">{number ?? label}</span>
      <div className="projection__stage" ref={stage} lang={CONTENT_LANGUAGE}>
        <div
          key={index}
          className="projection__text"
          data-verse={lines.length > 1}
          data-ready={ready}
          style={{ fontSize: size }}
          aria-live="polite"
        >
          {lines.map((line, position) => (
            <p key={position}>{line}</p>
          ))}
        </div>
        <div ref={ruler} className="projection__text projection__ruler" aria-hidden />
      </div>
      <footer className="projection__footer">
        <span className="projection__count">
          {index + 1} / {slides.length}
        </span>
        <span
          className="projection__progress"
          style={{ transform: `scaleX(${(index + 1) / slides.length})` }}
        />
        <Button
          variant="ghost"
          aria-label={words.actions.close}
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
