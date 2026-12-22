import { colorName } from "../../domain/annotations";
import type { MarkColor } from "../../domain/types";

export function MarkDot({ color, labelled = false }: { color: MarkColor; labelled?: boolean }) {
  return (
    <span
      className="mark-dot"
      data-mark={color}
      role={labelled ? "img" : undefined}
      aria-label={labelled ? `Marika ${colorName(color).toLowerCase()}` : undefined}
    />
  );
}
