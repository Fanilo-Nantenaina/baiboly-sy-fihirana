import { CONTENT_LANGUAGE } from "../../domain/language";
import { useWords } from "../../application/language/store";
import { usePassages } from "../../application/content/texts";
import { Button } from "../atoms/Button";
import { Sheet } from "../molecules/Sheet";

const VERSES_SHOWN = 12;

interface PeekSheetProps {
  query: string | null;
  onOpen: (query: string) => void;
  onClose: () => void;
}

/** Aperçu d’un renvoi, sans quitter la page lue. */
export function PeekSheet({ query, onOpen, onClose }: PeekSheetProps) {
  const { actions } = useWords();
  const { label, passages } = usePassages(query);
  return (
    <Sheet title={label ?? query ?? ""} open={query !== null} onClose={onClose}>
      {passages.map(({ label, verses }) => (
        <div key={label} className="peek" lang={CONTENT_LANGUAGE}>
          {verses.slice(0, VERSES_SHOWN).map(({ chapter, n, text }) => (
            <p key={`${chapter}:${n}`} className="stanza__line">
              <span className="verse__number">{n}</span> {text}
            </p>
          ))}
        </div>
      ))}
      <Button
        className="button--wide"
        onClick={() => {
          onClose();
          if (query !== null) onOpen(query);
        }}
      >
        {actions.open}
      </Button>
    </Sheet>
  );
}
