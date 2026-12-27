import { kindOf } from "../../domain/entryKind";
import { hymnRefOf } from "../../domain/hymnEntry";
import type { Entry } from "../../domain/types";
import { Heading } from "../atoms/Heading";
import { Icon } from "../atoms/Icon";
import { KIND_ICONS } from "../atoms/kindIcons";
import { FavoriteButton } from "../molecules/FavoriteButton";
import { ListRow } from "../molecules/ListRow";

interface FavoriteListProps {
  title: string;
  entries: Entry[];
  onOpen: (position: number) => void;
}

function describe(entry: Entry): { title: string; detail?: string } {
  const ref = hymnRefOf(entry);
  if (!ref || !entry.detail) return { title: entry.label, detail: entry.detail };
  return {
    title: `${ref.mark}. ${entry.detail}`,
    detail: entry.label.replace(` ${ref.mark}`, ""),
  };
}

export function FavoriteList({ title, entries, onOpen }: FavoriteListProps) {
  if (entries.length === 0) return null;
  return (
    <section className="home-section">
      <Heading level={3}>{title}</Heading>
      <ul className="list">
        {entries.map((entry, position) => (
          <ListRow
            key={entry.query}
            lead={<Icon name={KIND_ICONS[kindOf(entry)]} inked />}
            {...describe(entry)}
            trailing={<FavoriteButton entry={entry} />}
            onSelect={() => onOpen(position)}
          />
        ))}
      </ul>
    </section>
  );
}
