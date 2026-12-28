import { useWords } from "../../application/language/store";
import { chapterTitle } from "../../domain/chapters";
import type { Entry } from "../../domain/types";
import { Icon } from "../atoms/Icon";

interface PagerProps {
  /** Livre ouvert : ses chapitres sont nommés sans le répéter. */
  book?: string;
  previous: Entry | null;
  next: Entry | null;
  onMove: (step: -1 | 1) => void;
}

export function Pager({ book, previous, next, onMove }: PagerProps) {
  const { bible, dock } = useWords();
  if (!previous && !next) return null;
  const title = ({ label }: Entry) => (book ? chapterTitle(label, book, bible.chapter) : label);
  return (
    <nav className="pager-cards" aria-label={dock.around}>
      {previous && (
        <button type="button" className="pager-card" onClick={() => onMove(-1)}>
          <Icon name="back" />
          <span>{title(previous)}</span>
        </button>
      )}
      {next && (
        <button type="button" className="pager-card pager-card--next" onClick={() => onMove(1)}>
          <span>{title(next)}</span>
          <Icon name="forward" />
        </button>
      )}
    </nav>
  );
}
