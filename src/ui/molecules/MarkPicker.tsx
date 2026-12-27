import { MARK_COLORS } from "../../domain/annotations";
import type { MarkColor } from "../../domain/types";
import { Icon } from "../atoms/Icon";
import { MarkDot } from "../atoms/MarkDot";

interface MarkPickerProps {
  value: MarkColor | undefined;
  onPick: (color: MarkColor | null) => void;
}

export function MarkPicker({ value, onPick }: MarkPickerProps) {
  return (
    <div className="mark-picker" role="group" aria-label="Lokon’ny marika">
      {MARK_COLORS.map(({ id, name }) => (
        <button
          key={id}
          type="button"
          className="swatch"
          aria-pressed={id === value}
          onClick={() => onPick(id)}
        >
          <MarkDot color={id} />
          <span className="swatch__label">{name}</span>
        </button>
      ))}
      <button
        type="button"
        className="swatch"
        aria-label="Esorina ny marika"
        onClick={() => onPick(null)}
      >
        <span className="mark-dot mark-dot--none">
          <Icon name="close" />
        </span>
        <span className="swatch__label">Esorina</span>
      </button>
    </div>
  );
}
