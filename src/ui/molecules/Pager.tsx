import { chapterTitle } from "../../domain/chapters";
import type { Entry } from "../../domain/types";
import { Icon } from "../atoms/Icon";

interface PagerProps {
  book: string;
  previous: Entry | null;
  next: Entry | null;
  onMove: (step: -1 | 1) => void;
}

export function Pager({ book, previous, next, onMove }: PagerProps) {
  if (!previous && !next) return null;
  return (
    <nav className="pager-cards" aria-label="Teo aloha sy manaraka">
      {previous && (
        <button type="button" className="pager-card" onClick={() => onMove(-1)}>
          <Icon name="back" />
          <span>{chapterTitle(previous.label, book)}</span>
        </button>
      )}
      {next && (
        <button type="button" className="pager-card pager-card--next" onClick={() => onMove(1)}>
          <span>{chapterTitle(next.label, book)}</span>
          <Icon name="forward" />
        </button>
      )}
    </nav>
  );
}
