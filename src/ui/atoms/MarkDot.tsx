import { useWords } from "../../application/language/store";
import type { MarkColor } from "../../domain/types";

export function MarkDot({ color, labelled = false }: { color: MarkColor; labelled?: boolean }) {
  const { marks } = useWords();
  return (
    <span
      className="mark-dot"
      data-mark={color}
      role={labelled ? "img" : undefined}
      aria-label={labelled ? marks.named(marks.colors[color]) : undefined}
    />
  );
}
