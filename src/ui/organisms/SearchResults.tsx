import type { Hit } from "../../domain/types";
import { Message } from "../atoms/Message";
import { ListRow } from "../molecules/ListRow";

function Snippet({ text }: { text: string }) {
  return (
    <>
      {text
        .split(/(\[[^\]]*\])/)
        .map((part, index) =>
          part.startsWith("[") ? <mark key={index}>{part.slice(1, -1)}</mark> : part,
        )}
    </>
  );
}

export function SearchResults({ hits, onOpen }: { hits: Hit[]; onOpen: (query: string) => void }) {
  if (hits.length === 0) return <Message>Tsy nahitana na inona na inona.</Message>;
  return (
    <ul className="list">
      {hits.map((hit) => (
        <ListRow
          key={`${hit.kind}:${hit.target}`}
          lead={hit.kind === "hymn" ? "♪" : "✝"}
          title={hit.label}
          detail={<Snippet text={hit.snippet} />}
          onSelect={() => onOpen(hit.target)}
        />
      ))}
    </ul>
  );
}
