import type { Sequence } from "../../application/navigation/model";
import { useAsync } from "../../application/useAsync";
import { hymnRefOf } from "../../domain/hymnEntry";
import type { Answer, Entry } from "../../domain/types";
import { api } from "../../infrastructure/api";
import { Heading } from "../atoms/Heading";
import { Icon } from "../atoms/Icon";
import { LinkCard } from "../molecules/LinkCard";

interface RelatedEntriesProps {
  type: Extract<Answer["type"], "hymn" | "passages">;
  query: string;
  onOpen: (query: string, sequence?: Sequence) => void;
}

const TITLES = { hymn: "Vakiteny mifanaraka", passages: "Hira mifanaraka" };

function describe({ label, detail = "", ...entry }: Entry) {
  const ref = hymnRefOf({ label, ...entry });
  return ref
    ? { mark: ref.number, title: detail }
    : { mark: <Icon name="book" />, title: label, detail };
}

export function RelatedEntries({ type, query, onOpen }: RelatedEntriesProps) {
  const entries = useAsync(() => api.related(query), [query]).data ?? [];
  if (entries.length === 0) return null;
  return (
    <section className="related">
      <Heading level={3}>{TITLES[type]}</Heading>
      <div className="related__rail">
        {entries.map((entry, position) => (
          <LinkCard
            key={entry.query}
            {...describe(entry)}
            onSelect={() => onOpen(entry.query, { entries, position })}
          />
        ))}
      </div>
    </section>
  );
}
