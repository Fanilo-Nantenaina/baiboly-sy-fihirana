import type { VerseRange } from "../../domain/chapters";
import { Button } from "../atoms/Button";

interface NumberGridProps {
  numbers: number[];
  label: (n: number) => string;
  range?: VerseRange | null;
  onSelect: (n: number, element: HTMLElement) => void;
}

export function NumberGrid({ numbers, label, range, onSelect }: NumberGridProps) {
  const chosen = (n: number) => !!range && n >= range.from && n <= range.to;
  const isEnd = (n: number) => n === range?.from || n === range?.to;
  return (
    <div className="number-grid">
      {numbers.map((n) => (
        <Button
          key={n}
          variant="chip"
          active={isEnd(n)}
          className={chosen(n) && !isEnd(n) ? "is-between" : undefined}
          aria-label={label(n)}
          aria-pressed={range === undefined ? undefined : chosen(n)}
          onClick={(event) => onSelect(n, event.currentTarget)}
        >
          {n}
        </Button>
      ))}
    </div>
  );
}
