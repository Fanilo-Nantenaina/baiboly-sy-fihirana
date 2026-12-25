import type { Sequence } from "../../application/navigation/model";
import { useAsync } from "../../application/useAsync";
import { useHour, useToday } from "../../application/useNow";
import { api } from "../../infrastructure/api";
import { CardRail } from "../molecules/CardRail";
import { entryCard } from "../molecules/entryCard";

interface MomentHymnsProps {
  onOpen: (query: string, sequence: Sequence) => void;
}

/** Chants du temps de l’Église et de l’heure, renouvelés avec eux. */
export function MomentHymns({ onOpen }: MomentHymnsProps) {
  const day = useToday();
  const hour = useHour();
  const now = useAsync(() => api.suggestions(day, hour), [day, hour]);
  return (now.data ?? []).map(({ title, entries }) => (
    <CardRail
      key={title}
      title={title}
      subtitle="Hira mety amin’izao fotoana izao"
      cards={entries.map((entry, position) =>
        entryCard(entry, () => onOpen(entry.query, { entries, position })),
      )}
    />
  ));
}
