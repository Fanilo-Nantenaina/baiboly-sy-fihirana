import { useWords } from "../../application/language/store";
import { useState, type ReactNode } from "react";
import type { Entry } from "../../domain/types";
import { Button } from "../atoms/Button";
import { Heading } from "../atoms/Heading";
import { ListRow } from "../molecules/ListRow";

interface EntryListProps {
  title: string;
  entries: Entry[];
  preview?: number;
  action?: ReactNode;
  onOpen: (index: number) => void;
}

export function EntryList({ title, entries, preview = 5, action, onOpen }: EntryListProps) {
  const { actions } = useWords();
  const [expanded, setExpanded] = useState(false);
  if (entries.length === 0) return null;
  const visible = expanded ? entries : entries.slice(0, preview);
  return (
    <section className="home-section">
      <div className="home-section__header">
        <Heading level={3}>{title}</Heading>
        {action}
      </div>
      <ul className="list">
        {visible.map((entry, index) => (
          <ListRow
            key={entry.query}
            title={entry.label}
            detail={entry.detail}
            onSelect={() => onOpen(index)}
          />
        ))}
      </ul>
      {entries.length > preview && (
        <Button variant="ghost" onClick={() => setExpanded(!expanded)}>
          {expanded ? actions.showLess : actions.showAll(entries.length)}
        </Button>
      )}
    </section>
  );
}
