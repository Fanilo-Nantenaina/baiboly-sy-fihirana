import { useWords } from "../../application/language/store";
import type { Entry, HymnTheme, ProposedHymn } from "../../domain/types";
import { Button } from "../atoms/Button";
import { ContentCard } from "../atoms/ContentCard";
import { Icon } from "../atoms/Icon";
import { ProposedHymns } from "../molecules/ProposedHymns";
import { HymnOffer } from "./HymnOffer";

interface HymnChoiceProps {
  /** Ce que le livre propose à cette place. */
  proposed?: ProposedHymn[];
  /** Où choisir un autre chant. */
  themes: HymnTheme[];
  onPropose: (hymn: ProposedHymn) => void;
  onChoose: (hymn: Entry) => void;
  /** Ouvre le pavé : n’importe quel numéro, proposé ou non. */
  onType: () => void;
}

/** Une place de chant encore libre : un numéro à écrire, ou un chant proposé. */
export function HymnChoice(props: HymnChoiceProps) {
  const { hymns } = useWords();
  const { proposed = [], themes, onPropose, onChoose, onType } = props;
  return (
    <ContentCard label={hymns.hymn}>
      <div className="option-row">
        <Button onClick={onType}>
          <Icon name="add" /> {hymns.number}
        </Button>
        <ProposedHymns hymns={proposed} onSelect={onPropose} />
      </div>
      <HymnOffer themes={themes} onChoose={onChoose} />
    </ContentCard>
  );
}
