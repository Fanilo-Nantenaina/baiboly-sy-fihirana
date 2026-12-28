import { useWords } from "../../application/language/store";
import { useState } from "react";
import type { HitGroup, SearchResults as Results } from "../../domain/types";
import { Heading } from "../atoms/Heading";
import { Message } from "../atoms/Message";
import { ListRow } from "../molecules/ListRow";
import { MissingTexts } from "../molecules/MissingTexts";
import { SegmentedControl } from "../molecules/SegmentedControl";

type Filter = "all" | keyof Results;

const GROUPS: (keyof Results)[] = ["hymns", "prayers", "verses"];
const PREVIEW = 10;

function Snippet({ text }: { text: string }) {
  return text
    .split(/(\u0002[^\u0003]*\u0003)/)
    .map((part, index) =>
      part.startsWith("\u0002") ? <mark key={index}>{part.slice(1, -1)}</mark> : part,
    );
}

interface GroupProps {
  label: string;
  group: HitGroup;
  limit: number;
  onOpen: (query: string) => void;
}

function Group({ label, group, limit, onOpen }: GroupProps) {
  const { search } = useWords();
  if (group.total === 0) return null;
  const hits = group.hits.slice(0, limit);
  return (
    <section>
      <Heading level={3} subtitle={search.shown(hits.length, group.total)}>
        {label}
      </Heading>
      <ul className="list">
        {hits.map((hit) => (
          <ListRow
            key={hit.target}
            title={hit.label}
            detail={<Snippet text={hit.snippet} />}
            onSelect={() => onOpen(hit.target)}
          />
        ))}
      </ul>
    </section>
  );
}

interface SearchResultsProps {
  results: Results;
  onOpen: (query: string) => void;
}

export function SearchResults({ results, onOpen }: SearchResultsProps) {
  const { search, actions } = useWords();
  const [chosen, setFilter] = useState<Filter>("all");
  const total = GROUPS.reduce((sum, key) => sum + results[key].total, 0);
  if (total === 0)
    return (
      <>
        <MissingTexts />
        <Message>{search.nothing}</Message>
      </>
    );
  const found = GROUPS.filter((key) => results[key].total > 0);
  const filter = found.length > 1 ? chosen : found[0];
  const segments = [
    { value: "all" as Filter, label: `${search.all} (${total})` },
    ...found.map((key) => ({
      value: key as Filter,
      label: `${search.groups[key]} (${results[key].total})`,
    })),
  ];
  return (
    <>
      <MissingTexts />
      {found.length > 1 && (
        <SegmentedControl
          label={actions.filter}
          segments={segments}
          value={filter}
          onChange={setFilter}
        />
      )}
      {found
        .filter((key) => filter === "all" || filter === key)
        .map((key) => (
          <Group
            key={key}
            label={search.groups[key]}
            group={results[key]}
            limit={filter === "all" ? PREVIEW : results[key].hits.length}
            onOpen={onOpen}
          />
        ))}
    </>
  );
}
