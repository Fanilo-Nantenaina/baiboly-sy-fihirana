import { useState } from "react";
import type { HitGroup, SearchResults as Results } from "../../domain/types";
import { Heading } from "../atoms/Heading";
import { Message } from "../atoms/Message";
import { ListRow } from "../molecules/ListRow";
import { MissingTexts } from "../molecules/MissingTexts";
import { SegmentedControl } from "../molecules/SegmentedControl";

type Filter = "all" | keyof Results;

const GROUPS: { key: keyof Results; label: string }[] = [
  { key: "hymns", label: "Fihirana" },
  { key: "prayers", label: "Vavaka" },
  { key: "verses", label: "Baiboly" },
];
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
  if (group.total === 0) return null;
  const hits = group.hits.slice(0, limit);
  return (
    <section>
      <Heading level={3} subtitle={`${hits.length} amin’ny ${group.total}`}>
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
  const [chosen, setFilter] = useState<Filter>("all");
  const total = GROUPS.reduce((sum, { key }) => sum + results[key].total, 0);
  if (total === 0)
    return (
      <>
        <MissingTexts />
        <Message>Tsy nahitana na inona na inona.</Message>
      </>
    );
  const found = GROUPS.filter(({ key }) => results[key].total > 0);
  const filter = found.length > 1 ? chosen : found[0].key;
  const segments = [
    { value: "all" as Filter, label: `Rehetra (${total})` },
    ...found.map(({ key, label }) => ({
      value: key as Filter,
      label: `${label} (${results[key].total})`,
    })),
  ];
  return (
    <>
      <MissingTexts />
      {found.length > 1 && (
        <SegmentedControl label="Sivana" segments={segments} value={filter} onChange={setFilter} />
      )}
      {found
        .filter(({ key }) => filter === "all" || filter === key)
        .map(({ key, label }) => (
          <Group
            key={key}
            label={label}
            group={results[key]}
            limit={filter === "all" ? PREVIEW : results[key].hits.length}
            onOpen={onOpen}
          />
        ))}
    </>
  );
}
