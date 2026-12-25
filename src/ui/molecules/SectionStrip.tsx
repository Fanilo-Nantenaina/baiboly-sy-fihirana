import { useEffect, useRef } from "react";
import { Button } from "../atoms/Button";

interface SectionStripProps {
  label: string;
  sections: { id: number; title: string }[];
  /** Partie que l’on lit. */
  current: number | null;
  onSelect: (id: number) => void;
}

/** Raccourcis vers les parties d’une longue page ; celle que l’on lit reste en vue. */
export function SectionStrip({ label, sections, current, onSelect }: SectionStripProps) {
  const strip = useRef<HTMLElement>(null);
  const titled = sections.filter(({ title }) => title);
  useEffect(() => {
    const chip = strip.current?.querySelector<HTMLElement>("[aria-current]");
    if (!strip.current || !chip) return;
    const left = chip.offsetLeft - (strip.current.clientWidth - chip.offsetWidth) / 2;
    strip.current.scrollTo({ left, behavior: "smooth" });
  }, [current]);
  if (titled.length === 0) return null;
  return (
    <nav className="section-strip" aria-label={label} ref={strip}>
      {titled.map(({ id, title }) => (
        <Button
          key={id}
          variant="chip"
          aria-current={id === current ? "step" : undefined}
          onClick={() => onSelect(id)}
        >
          {title}
        </Button>
      ))}
    </nav>
  );
}
