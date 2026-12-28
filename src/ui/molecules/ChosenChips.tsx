import { useWords } from "../../application/language/store";
import { Button } from "../atoms/Button";
import { Icon } from "../atoms/Icon";

interface ChosenChipsProps {
  label: string;
  items: string[];
  onRemove: (position: number) => void;
}

/** Ce qui s’ouvrira à la suite, dans l’ordre des ajouts. */
export function ChosenChips({ label, items, onRemove }: ChosenChipsProps) {
  const { actions } = useWords();
  if (items.length === 0) return null;
  return (
    <div className="chosen-chips" role="group" aria-label={label}>
      {items.map((item, position) => (
        <Button
          key={`${position} ${item}`}
          variant="chip"
          aria-label={actions.removeItem(item)}
          onClick={() => onRemove(position)}
        >
          {item} <Icon name="close" />
        </Button>
      ))}
    </div>
  );
}
