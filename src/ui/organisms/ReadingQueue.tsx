import type { Queue } from "../../application/useQueue";
import { Button } from "../atoms/Button";
import { Icon } from "../atoms/Icon";
import { ChosenChips } from "../molecules/ChosenChips";

interface ReadingQueueProps {
  queue: Queue;
  /** Versets touchés, pas encore ajoutés. */
  chosen?: string | null;
  onAdded?: () => void;
  onOpen: (query: string) => void;
}

export function ReadingQueue({ queue, chosen = null, onAdded, onOpen }: ReadingQueueProps) {
  const { items, add, remove, take } = queue;
  const visible = chosen !== null || items.length > 0;
  return (
    <div className="choice-bar" data-visible={visible} inert={!visible}>
      <ChosenChips label="Hovakina misesy" items={items} onRemove={remove} />
      <div className="choice-bar__actions">
        {chosen !== null && (
          <Button
            variant="chip"
            onClick={() => {
              add(chosen);
              onAdded?.();
            }}
          >
            <Icon name="add" /> Ampio hafa
          </Button>
        )}
        <Button onClick={() => onOpen(take(chosen))}>
          Sokafana {items.length === 0 ? chosen : "miaraka"}
        </Button>
      </div>
      {items.length > 0 && chosen === null && (
        <p className="picker-hint">Misafidiana boky hanampiana azy, na sokafana avy hatrany.</p>
      )}
    </div>
  );
}
