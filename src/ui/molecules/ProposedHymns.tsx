import { proposalMark, proposalName } from "../../domain/proposedHymn";
import type { ProposedHymn } from "../../domain/types";
import { Button } from "../atoms/Button";

interface ProposedHymnsProps {
  hymns: ProposedHymn[];
  onSelect: (hymn: ProposedHymn) => void;
}

/** Chants que le livre propose, à choisir. */
export function ProposedHymns({ hymns, onSelect }: ProposedHymnsProps) {
  return hymns.map((hymn) => (
    <Button
      key={hymn.number}
      variant="chip"
      aria-label={proposalName(hymn)}
      onClick={() => onSelect(hymn)}
    >
      {proposalMark(hymn)}
    </Button>
  ));
}
