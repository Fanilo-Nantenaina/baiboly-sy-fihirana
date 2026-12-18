import { Button } from "../atoms/Button";

interface NumberGridProps {
  count: number;
  label: (n: number) => string;
  onSelect: (n: number) => void;
}

export function NumberGrid({ count, label, onSelect }: NumberGridProps) {
  return (
    <div className="number-grid">
      {Array.from({ length: count }, (_, index) => index + 1).map((n) => (
        <Button key={n} variant="chip" aria-label={label(n)} onClick={() => onSelect(n)}>
          {n}
        </Button>
      ))}
    </div>
  );
}
