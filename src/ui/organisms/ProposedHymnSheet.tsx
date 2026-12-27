import { proposalName } from "../../domain/proposedHymn";
import type { ProposedHymn } from "../../domain/types";
import { useAsync } from "../../application/useAsync";
import { api } from "../../infrastructure/api";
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
  const query = hymn && String(hymn.number);
  const answer = useAsync(() => (query ? api.ask(query, "hymns") : Promise.resolve(null)), [query])
    .data?.answer;
  return (
    <Sheet title={hymn ? proposalName(hymn) : ""} open={hymn !== null} onClose={onClose}>
      {hymn && answer?.type === "hymn" && <HymnView hymn={answer.value} only={hymn.stanzas} />}
      <Button
        className="button--wide"
        onClick={() => {
          onClose();
          if (query) onOpen(query);
        }}
      >
        Sokafana manontolo
      </Button>
    </Sheet>
  );
}
