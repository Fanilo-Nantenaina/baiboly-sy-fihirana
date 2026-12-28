import { useWords } from "../../application/language/store";
import { MARK_COLORS } from "../../domain/annotations";
import type { MarkColor } from "../../domain/types";
import { Icon } from "../atoms/Icon";
import { MarkDot } from "../atoms/MarkDot";

interface MarkPickerProps {
  value: MarkColor | undefined;
  onPick: (color: MarkColor | null) => void;
}

export function MarkPicker({ value, onPick }: MarkPickerProps) {
  const { marks, actions } = useWords();
  return (
    <div className="mark-picker" role="group" aria-label={marks.picker}>
      {MARK_COLORS.map((color) => (
        <button
          key={color}
          type="button"
          className="swatch"
          aria-pressed={color === value}
          onClick={() => onPick(color)}
        >
          <MarkDot color={color} />
          <span className="swatch__label">{marks.colors[color]}</span>
        </button>
      ))}
      <button
        type="button"
        className="swatch"
        aria-label={marks.remove}
        onClick={() => onPick(null)}
      >
        <span className="mark-dot mark-dot--none">
          <Icon name="close" />
        </span>
        <span className="swatch__label">{actions.remove}</span>
      </button>
    </div>
  );
}
