import { useWords } from "../../application/language/store";
import type { Sequence } from "../../application/navigation/model";
import { useNavigation } from "../../application/navigation/store";
import { placeOf } from "../../application/shelf/collections";
import { useShelf } from "../../application/shelf/store";
import { today } from "../../application/calendar";
import type { Board } from "../../domain/types";
import { Button } from "../atoms/Button";
import { Message } from "../atoms/Message";
import { ListRow } from "../molecules/ListRow";

interface BoardViewProps {
  board: Board;
  onOpen: (query: string, sequence?: Sequence) => void;
}

export function BoardView({ board, onOpen }: BoardViewProps) {
  const { dates, search } = useWords();
  const { go } = useNavigation();
  const { createCollection } = useShelf();
  const { entries, missing } = board;
  const keep = async () => {
    const collection = await createCollection(dates.date(today()), entries);
    go(placeOf(collection));
  };
  return (
    <section className="board">
      {missing.length > 0 && <Message>{search.missing(missing.join(", "))}</Message>}
      <ol className="list">
        {entries.map(({ query, label, detail }, position) => (
          <ListRow
            key={position}
            lead={position + 1}
            title={label}
            detail={detail}
            onSelect={() => onOpen(query, { entries, position })}
          />
        ))}
      </ol>
      <Button variant="chip" className="button--wide" onClick={keep}>
        {search.keep}
      </Button>
    </section>
  );
}
