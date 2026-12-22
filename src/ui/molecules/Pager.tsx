import type { Entry } from "../../domain/types";
import { Button } from "../atoms/Button";

interface PagerProps {
  previous: Entry | null;
  next: Entry | null;
  onMove: (step: -1 | 1) => void;
}

export function Pager({ previous, next, onMove }: PagerProps) {
  if (!previous && !next) return null;
  return (
    <nav className="pager" aria-label="Teo aloha sy manaraka">
      <Button variant="ghost" disabled={!previous} onClick={() => onMove(-1)}>
        ‹ {previous?.label}
      </Button>
      <Button variant="ghost" disabled={!next} onClick={() => onMove(1)}>
        {next?.label} ›
      </Button>
    </nav>
  );
}
