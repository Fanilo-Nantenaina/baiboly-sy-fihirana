import { useWords } from "../../application/language/store";
import { useNavigation } from "../../application/navigation/store";
import { placeOf } from "../../application/shelf/collections";
import { useShelf } from "../../application/shelf/store";
import { EmptyState } from "../molecules/EmptyState";
import { CollectionRows } from "../molecules/CollectionRows";
import { NameForm } from "../molecules/NameForm";
import { Screen } from "../templates/Screen";

export function CollectionsPage() {
  const { collections: words, pages, actions } = useWords();
  const { go, up } = useNavigation();
  const { collections, createCollection } = useShelf();
  const open = (id: number) => go(placeOf(id));
  return (
    <Screen title={pages.collections} onBack={up} scrollKey="collections">
      {collections.length === 0 && <EmptyState words={words.noneWords}>{words.none}</EmptyState>}
      <NameForm
        label={words.created}
        action={actions.add}
        onSubmit={(name) => createCollection(name, []).then(open)}
      />
      <CollectionRows collections={collections} onSelect={open} />
    </Screen>
  );
}
