import { useWords } from "../../application/language/store";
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
  const { bible, actions } = useWords();
  const { items, add, remove, take } = queue;
  const visible = chosen !== null || items.length > 0;
  return (
    <div className="choice-bar" data-visible={visible} inert={!visible}>
      <ChosenChips label={bible.queue} items={items} onRemove={remove} />
      <div className="choice-bar__actions">
        {chosen !== null && (
          <Button
            variant="chip"
            onClick={() => {
              add(chosen);
              onAdded?.();
            }}
          >
            <Icon name="add" /> {bible.queueMore}
          </Button>
        )}
        <Button onClick={() => onOpen(take(chosen))}>
          {items.length === 0 ? actions.openItem(chosen ?? "") : bible.queueOpen}
        </Button>
      </div>
      {items.length > 0 && chosen === null && <p className="picker-hint">{bible.queueHint}</p>}
    </div>
  );
}
