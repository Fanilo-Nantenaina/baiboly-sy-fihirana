import { useWords } from "../../application/language/store";
import { useNavigation } from "../../application/navigation/store";
import { useMomentHymns } from "../../application/content/suggestions";
import { CardRail } from "../molecules/CardRail";
import { entryCard } from "../molecules/entryCard";

/** Chants du temps de l’Église et de l’heure, renouvelés avec eux. */
export function MomentHymns() {
  const { hymns } = useWords();
  const { open } = useNavigation();
  return useMomentHymns().map(({ title, entries }) => (
    <CardRail
      key={title}
      title={title}
      subtitle={hymns.ofTheMoment}
      cards={entries.map((entry, position) =>
        entryCard(entry, () => open(entry.query, { entries, position })),
      )}
    />
  ));
}
