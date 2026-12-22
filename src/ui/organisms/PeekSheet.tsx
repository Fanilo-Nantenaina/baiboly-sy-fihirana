import { useAsync } from "../../application/useAsync";
import { api } from "../../infrastructure/api";
import { Button } from "../atoms/Button";
import { ContentCard } from "../atoms/ContentCard";
import { Sheet } from "../molecules/Sheet";

const VERSES_SHOWN = 12;

interface PeekSheetProps {
  query: string | null;
  onOpen: (query: string) => void;
  onClose: () => void;
}

/** Aperçu d’un renvoi, sans quitter la page lue. */
export function PeekSheet({ query, onOpen, onClose }: PeekSheetProps) {
  const reply = useAsync(
    () => (query === null ? Promise.resolve(null) : api.ask(query, "bible")),
    [query],
  );
  const answer = reply.data?.answer;
  const passages = answer?.type === "passages" ? answer.value : [];
  return (
    <Sheet title={reply.data?.entry?.label ?? query ?? ""} open={query !== null} onClose={onClose}>
      {passages.map(({ label, verses }) => (
        <ContentCard key={label}>
          {verses.slice(0, VERSES_SHOWN).map(({ chapter, n, text }) => (
            <p key={`${chapter}:${n}`} className="stanza__line">
              <span className="verse__number">{n}</span> {text}
            </p>
          ))}
        </ContentCard>
      ))}
      <Button
        className="button--wide"
        onClick={() => {
          onClose();
          if (query !== null) onOpen(query);
        }}
      >
        Sokafana
      </Button>
    </Sheet>
  );
}
