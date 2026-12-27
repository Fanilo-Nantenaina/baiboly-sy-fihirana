import type { Collection } from "../../domain/types";
import { Icon } from "../atoms/Icon";
import { ListRow } from "./ListRow";

interface CollectionRowsProps {
  collections: Collection[];
  onSelect: (id: number) => void;
}

export function CollectionRows({ collections, onSelect }: CollectionRowsProps) {
  return (
    <ul className="list">
      {collections.map(({ id, name, entries }) => (
        <ListRow
          key={id}
          lead={<Icon name="list" inked />}
          title={name}
          detail={entries.map((entry) => entry.label).join(" · ")}
          onSelect={() => onSelect(id)}
        />
      ))}
    </ul>
  );
}
