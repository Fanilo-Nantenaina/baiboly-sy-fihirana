import { useNavigation } from "../../application/navigation/store";
import { useShelf } from "../../application/shelf/store";
import { Button } from "../atoms/Button";
import { Message } from "../atoms/Message";
import { ListRow } from "../molecules/ListRow";
import { Screen } from "../templates/Screen";

export function HistoryPage() {
  const { go, up } = useNavigation();
  const { history, clearHistory } = useShelf();
  return (
    <Screen
      title="Vao novakina"
      onBack={up}
      scrollKey="history"
      actions={
        history.length > 0 && (
          <Button variant="ghost" onClick={clearHistory}>
            Fafao
          </Button>
        )
      }
    >
      {history.length === 0 && <Message>Mbola tsy nisy novakinao.</Message>}
      <ul className="list">
        {history.map(({ query, label, detail }) => (
          <ListRow
            key={query}
            title={label}
            detail={detail}
            onSelect={() => go({ tab: "menu", page: "history", query })}
          />
        ))}
      </ul>
    </Screen>
  );
}
