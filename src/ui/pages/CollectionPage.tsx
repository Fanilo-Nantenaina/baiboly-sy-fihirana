import { useWords } from "../../application/language/store";
import { useState } from "react";
import { useNavigation } from "../../application/navigation/store";
import { placeOf, removeAt, shift } from "../../application/shelf/collections";
import { useShelf } from "../../application/shelf/store";
import { Button } from "../atoms/Button";
import { Icon } from "../atoms/Icon";
import { Message } from "../atoms/Message";
import { EditableRow } from "../molecules/EditableRow";
import { ListRow } from "../molecules/ListRow";
import { NameForm } from "../molecules/NameForm";
import { Screen } from "../templates/Screen";

export function CollectionPage({ id }: { id: number }) {
  const { collections: words, pages, actions } = useWords();
  const { go, up } = useNavigation();
  const { collections, saveCollection, deleteCollection } = useShelf();
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const collection = collections.find((c) => c.id === id);
  if (!collection) {
    return (
      <Screen title={pages.collections} onBack={up}>
        <Message>{words.gone}</Message>
      </Screen>
    );
  }
  const { name, entries } = collection;
  return (
    <Screen
      title={name}
      onBack={up}
      scrollKey={`collection-${id}`}
      actions={
        <Button variant="ghost" aria-pressed={editing} onClick={() => setEditing(!editing)}>
          {editing ? words.changed : words.change}
        </Button>
      }
    >
      {editing && (
        <NameForm
          label={words.name}
          initial={name}
          action={actions.save}
          onSubmit={(next) => saveCollection({ ...collection, name: next })}
        />
      )}
      {entries.length === 0 && <Message>{words.empty}</Message>}
      <ul className="list">
        {entries.map((entry, index) =>
          editing ? (
            <EditableRow
              key={entry.query}
              id={entry.query}
              label={entry.label}
              first={index === 0}
              last={index === entries.length - 1}
              onShift={(step) => saveCollection(shift(collection, index, step))}
            >
              <Button
                variant="ghost"
                aria-label={actions.removeItem(entry.label)}
                onClick={() => saveCollection(removeAt(collection, index))}
              >
                <Icon name="trash" />
              </Button>
            </EditableRow>
          ) : (
            <ListRow
              key={entry.query}
              lead={index + 1}
              title={entry.label}
              detail={entry.detail}
              onSelect={() =>
                go({
                  ...placeOf(id),
                  query: entry.query,
                  sequence: { title: name, entries, position: index },
                })
              }
            />
          ),
        )}
      </ul>
      {editing && (
        <Button
          variant={confirming ? "primary" : "ghost"}
          onClick={() => (confirming ? deleteCollection(id).then(up) : setConfirming(true))}
          onBlur={() => setConfirming(false)}
        >
          {confirming ? words.eraseSure : words.erase}
        </Button>
      )}
    </Screen>
  );
}
