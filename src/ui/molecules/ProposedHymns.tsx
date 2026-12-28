import { useWords } from "../../application/language/store";
import { proposalMark } from "../../domain/proposedHymn";
import type { ProposedHymn } from "../../domain/types";
import { Button } from "../atoms/Button";

interface ProposedHymnsProps {
  hymns: ProposedHymn[];
  onSelect: (hymn: ProposedHymn) => void;
}

/** Chants que le livre propose, à choisir. */
export function ProposedHymns({ hymns, onSelect }: ProposedHymnsProps) {
  const { hymns: words } = useWords();
  return hymns.map((hymn) => (
    <Button
      key={hymn.number}
      variant="chip"
      aria-label={words.named(hymn.number, hymn.stanzas?.join(", "))}
      onClick={() => onSelect(hymn)}
    >
      {proposalMark(hymn)}
    </Button>
  ));
}
