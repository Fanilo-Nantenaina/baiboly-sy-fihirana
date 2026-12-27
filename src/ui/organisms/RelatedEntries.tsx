import { toInputDate } from "../../application/calendar";
import { formatDate } from "../../domain/dates";
import { useRelated } from "../../application/content/suggestions";
import type { Sequence } from "../../application/navigation/model";
import { useNavigation } from "../../application/navigation/store";
import type { Kinship } from "../../domain/types";
import { Icon } from "../atoms/Icon";
import { CardRail } from "../molecules/CardRail";
import { entryCard } from "../molecules/entryCard";

interface RelatedEntriesProps {
  query: string;
  onOpen: (query: string, sequence?: Sequence) => void;
}

const TITLES: Record<Kinship, string> = {
  parallels: "Andinin-teny mifanakaiky",
  hymns: "Hira mifanaraka",
  sung: "Andinin-teny mifanakaiky",
  readings: "Vakiteny mifanaraka",
  kindred: "Hira mitovy hevitra",
};

export function RelatedEntries({ query, onOpen }: RelatedEntriesProps) {
  const { go } = useNavigation();
  const { related, celebrations } = useRelated(query);
  return (
    <>
      {related.map(({ kind, entries }) => (
        <CardRail
          key={kind}
          title={TITLES[kind]}
          cards={entries.map((entry, position) =>
            entryCard(entry, () => onOpen(entry.query, { entries, position })),
          )}
        />
      ))}
      <CardRail
        title="Vakina amin’ny"
        cards={celebrations.map(({ name, date }) => ({
          id: name,
          mark: <Icon name="sunday" inked />,
          title: name,
          detail: formatDate(date),
          onSelect: () => go({ tab: "sunday", date: toInputDate(date) }),
        }))}
      />
    </>
  );
}
