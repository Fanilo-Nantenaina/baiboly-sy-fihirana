import { useWords } from "../../application/language/store";
import { append } from "../../application/shelf/collections";
import { useShelf } from "../../application/shelf/store";
import { useToast } from "../../application/toast";
import type { Entry } from "../../domain/types";
import { ActionRow } from "../molecules/ActionRow";
import { NameForm } from "../molecules/NameForm";

export function CollectionPicker({ entry, onDone }: { entry: Entry; onDone: () => void }) {
  const { collections: words, actions } = useWords();
  const { collections, createCollection, saveCollection } = useShelf();
  const notify = useToast();
  const finish = (action: Promise<unknown>, name: string) =>
    action.then(() => {
      notify(words.added(name));
      onDone();
    });
  return (
    <div className="collection-picker">
      {collections.map((collection) => (
        <ActionRow
          key={collection.id}
          icon="list"
          label={collection.name}
          onSelect={() => finish(saveCollection(append(collection, entry)), collection.name)}
        />
      ))}
      <NameForm
        label={words.created}
        action={actions.add}
        onSubmit={(name) => finish(createCollection(name, [entry]), name)}
      />
    </div>
  );
}
