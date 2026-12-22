import type { Entry } from "../../domain/types";
import { Button } from "../atoms/Button";
import { Icon } from "../atoms/Icon";

interface RecentChipsProps {
  caption: string;
  empty: string;
  items: { entry: Entry; label: string }[];
  onOpen: (entry: Entry) => void;
}

export function RecentChips({ caption, empty, items, onOpen }: RecentChipsProps) {
  return (
    <div className="recent">
      <span className="recent__caption">
        <Icon name="history" />
        {items.length > 0 ? caption : empty}
      </span>
      {items.length > 0 && (
        <div className="option-row">
          {items.map(({ entry, label }) => (
            <Button
              key={entry.query}
              variant="chip"
              aria-label={entry.label}
              onClick={() => onOpen(entry)}
            >
              {label}
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}
