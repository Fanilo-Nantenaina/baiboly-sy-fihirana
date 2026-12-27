import { useNavigation } from "../../application/navigation/store";
import { placeOf } from "../../application/shelf/collections";
import { useShelf } from "../../application/shelf/store";
import { EmptyState } from "../molecules/EmptyState";
import { CollectionRows } from "../molecules/CollectionRows";
import { NameForm } from "../molecules/NameForm";
import { Screen } from "../templates/Screen";

export function CollectionsPage() {
  const { go, up } = useNavigation();
  const { collections, createCollection } = useShelf();
  const open = (id: number) => go(placeOf(id));
  return (
    <Screen title="Lisitra" onBack={up} scrollKey="collections">
      {collections.length === 0 && (
        <EmptyState words="Ho an’ny fotoana manaraka">
          Omanina mialoha ny hiran’ny fotoana : omena anarana ny lisitra, dia ampiana ny hira eo
          am-pamakiana azy.
        </EmptyState>
      )}
      <NameForm
        label="Lisitra vaovao"
        action="Ampiana"
        onSubmit={(name) => createCollection(name, []).then(open)}
      />
      <CollectionRows collections={collections} onSelect={open} />
    </Screen>
  );
}
