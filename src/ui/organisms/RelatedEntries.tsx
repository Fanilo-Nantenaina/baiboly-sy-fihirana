import { useWords } from "../../application/language/store";
import { toInputDate } from "../../application/calendar";
import { useRelated } from "../../application/content/suggestions";
import type { Sequence } from "../../application/navigation/model";
import { useNavigation } from "../../application/navigation/store";
import { Icon } from "../atoms/Icon";
import { CardRail } from "../molecules/CardRail";
import { entryCard } from "../molecules/entryCard";

interface RelatedEntriesProps {
  query: string;
  onOpen: (query: string, sequence?: Sequence) => void;
}

export function RelatedEntries({ query, onOpen }: RelatedEntriesProps) {
  const { reader, dates } = useWords();
  const { go } = useNavigation();
  const { related, celebrations } = useRelated(query);
  return (
    <>
      {related.map(({ kind, entries }) => (
        <CardRail
          key={kind}
          title={reader.kinships[kind]}
          cards={entries.map((entry, position) =>
            entryCard(entry, () => onOpen(entry.query, { entries, position })),
          )}
        />
      ))}
      <CardRail
        title={reader.readOn}
        cards={celebrations.map(({ name, date }) => ({
          id: name,
          mark: <Icon name="sunday" inked />,
          title: name,
          detail: dates.date(date),
          onSelect: () => go({ tab: "sunday", date: toInputDate(date) }),
        }))}
      />
    </>
  );
}
