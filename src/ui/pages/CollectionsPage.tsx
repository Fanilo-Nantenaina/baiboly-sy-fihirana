import { useNavigation } from "../../application/navigation/store";
import { placeOf } from "../../application/shelf/collections";
import { useShelf } from "../../application/shelf/store";
import { Message } from "../atoms/Message";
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
        <Message>
          Omano mialoha ny hiran’ny fotoana : omeo anarana ny lisitra, dia ampio ny hira avy eo
          am-pamakiana azy.
        </Message>
      )}
      <NameForm
        label="Lisitra vaovao"
        action="Ampio"
        onSubmit={(name) => createCollection(name, []).then(open)}
      />
      <CollectionRows collections={collections} onSelect={open} />
    </Screen>
  );
}
