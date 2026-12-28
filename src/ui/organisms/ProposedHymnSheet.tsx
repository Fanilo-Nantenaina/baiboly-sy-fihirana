import { useWords } from "../../application/language/store";
import type { ProposedHymn } from "../../domain/types";
import { useHymn } from "../../application/content/texts";
import { Button } from "../atoms/Button";
import { Sheet } from "../molecules/Sheet";
import { HymnView } from "./HymnView";

interface ProposedHymnSheetProps {
  hymn: ProposedHymn | null;
  onOpen: (query: string) => void;
  onClose: () => void;
}

/** Ce qui se chante d’un chant proposé, sans quitter la cérémonie. */
export function ProposedHymnSheet({ hymn, onOpen, onClose }: ProposedHymnSheetProps) {
  const { hymns } = useWords();
  const query = hymn && String(hymn.number);
  const sung = useHymn(query);
  return (
    <Sheet
      title={hymn ? hymns.named(hymn.number, hymn.stanzas?.join(", ")) : ""}
      open={hymn !== null}
      onClose={onClose}
    >
      {hymn && sung && <HymnView hymn={sung} only={hymn.stanzas} />}
      <Button
        className="button--wide"
        onClick={() => {
          onClose();
          if (query) onOpen(query);
        }}
      >
        {hymns.openWhole}
      </Button>
    </Sheet>
  );
}
