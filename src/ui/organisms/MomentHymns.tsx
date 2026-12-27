import { useNavigation } from "../../application/navigation/store";
import { useMomentHymns } from "../../application/content/suggestions";
import { CardRail } from "../molecules/CardRail";
import { entryCard } from "../molecules/entryCard";

/** Chants du temps de l’Église et de l’heure, renouvelés avec eux. */
export function MomentHymns() {
  const { open } = useNavigation();
  return useMomentHymns().map(({ title, entries }) => (
    <CardRail
      key={title}
      title={title}
      subtitle="Hira mety amin’izao fotoana izao"
      cards={entries.map((entry, position) =>
        entryCard(entry, () => open(entry.query, { entries, position })),
      )}
    />
  ));
}
