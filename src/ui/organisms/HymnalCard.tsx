import { hymnRefOf } from "../../domain/hymnEntry";
import type { Entry } from "../../domain/types";
import { Button } from "../atoms/Button";
import { Icon } from "../atoms/Icon";
import { RecentChips } from "../molecules/RecentChips";

const RECENT = 4;

interface HymnalCardProps {
  id: string;
  name: string;
  history: Entry[];
  onOpen: (query: string) => void;
  onBrowse: () => void;
}

export function HymnalCard({ id, name, history, onOpen, onBrowse }: HymnalCardProps) {
  const recent = history.flatMap((entry) => {
    const ref = hymnRefOf(entry);
    return ref?.hymnal === id ? [{ entry, label: String(ref.number) }] : [];
  });
  return (
    <article className="hymnal-card">
      <Icon name="music" />
      <div className="hymnal-card__body">
        <h2>{name}</h2>
        <RecentChips
          caption="Nohiraina farany"
          empty="Mbola tsy nisy nohirainao"
          items={recent.slice(0, RECENT)}
          onOpen={(entry) => onOpen(entry.query)}
        />
        <Button variant="ghost" onClick={onBrowse} aria-label={`Lisitra feno : ${name}`}>
          Lisitra feno <Icon name="forward" />
        </Button>
      </div>
    </article>
  );
}
