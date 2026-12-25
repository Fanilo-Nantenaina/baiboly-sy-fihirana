import { useState } from "react";
import { useNavigation } from "../../application/navigation/store";
import { removeAt, shift } from "../../application/shelf/collections";
import { useShelf } from "../../application/shelf/store";
import { Button } from "../atoms/Button";
import { Icon } from "../atoms/Icon";
import { Message } from "../atoms/Message";
import { EditableRow } from "../molecules/EditableRow";
import { ListRow } from "../molecules/ListRow";
import { NameForm } from "../molecules/NameForm";
import { Screen } from "../templates/Screen";

export function CollectionPage({ id }: { id: number }) {
  const { go, up } = useNavigation();
  const { collections, saveCollection, deleteCollection } = useShelf();
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const collection = collections.find((c) => c.id === id);
  if (!collection) {
    return (
      <Screen title="Lisitra" onBack={up}>
        <Message>Tsy misy intsony ity lisitra ity.</Message>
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
          {editing ? "Vita" : "Ovay"}
        </Button>
      }
    >
      {editing && (
        <NameForm
          label="Anaran’ny lisitra"
          initial={name}
          action="Tehirizo"
          onSubmit={(next) => saveCollection({ ...collection, name: next })}
        />
      )}
      {entries.length === 0 && <Message>Tsy mbola misy ato anatin’ity lisitra ity.</Message>}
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
                aria-label={`Esory ny ${entry.label}`}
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
                  tab: "ask",
                  collection: id,
                  query: entry.query,
                  sequence: { entries, position: index },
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
          {confirming ? "Tsindrio indray raha tena hofafana" : "Fafao ity lisitra ity"}
        </Button>
      )}
    </Screen>
  );
}
