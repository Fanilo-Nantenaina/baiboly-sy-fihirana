import type { Sequence } from "../../application/navigation/model";
import { useAsync } from "../../application/useAsync";
import type { Answer } from "../../domain/types";
import { api } from "../../infrastructure/api";
import { EntryList } from "./EntryList";

interface RelatedEntriesProps {
  type: Extract<Answer["type"], "hymn" | "passages">;
  query: string;
  onOpen: (query: string, sequence?: Sequence) => void;
}

const TITLES = {
  hymn: "Vakina miaraka amin’ity hira ity",
  passages: "Hira mifanaraka amin’ity teny ity",
};

export function RelatedEntries({ type, query, onOpen }: RelatedEntriesProps) {
  const entries = useAsync(() => api.related(query), [query]).data ?? [];
  return (
    <EntryList
      title={TITLES[type]}
      entries={entries}
      preview={4}
      onOpen={(position) => onOpen(entries[position].query, { entries, position })}
    />
  );
}
