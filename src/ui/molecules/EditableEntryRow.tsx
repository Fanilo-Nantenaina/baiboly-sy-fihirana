import type { Entry } from "../../domain/types";
import { Button } from "../atoms/Button";
import { Icon } from "../atoms/Icon";

interface EditableEntryRowProps {
  entry: Entry;
  first: boolean;
  last: boolean;
  onShift: (step: -1 | 1) => void;
  onRemove: () => void;
}

export function EditableEntryRow({ entry, first, last, onShift, onRemove }: EditableEntryRowProps) {
  return (
    <li className="editable-row">
      <span className="editable-row__label">{entry.label}</span>
      <Button
        variant="ghost"
        aria-label={`Akaro ny ${entry.label}`}
        disabled={first}
        onClick={() => onShift(-1)}
      >
        <Icon name="up" />
      </Button>
      <Button
        variant="ghost"
        aria-label={`Ampidino ny ${entry.label}`}
        disabled={last}
        onClick={() => onShift(1)}
      >
        <Icon name="down" />
      </Button>
      <Button variant="ghost" aria-label={`Esory ny ${entry.label}`} onClick={onRemove}>
        <Icon name="trash" />
      </Button>
    </li>
  );
}
