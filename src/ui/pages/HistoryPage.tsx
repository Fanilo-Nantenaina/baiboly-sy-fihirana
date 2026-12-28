import { useWords } from "../../application/language/store";
import { useNavigation } from "../../application/navigation/store";
import { useShelf } from "../../application/shelf/store";
import { Button } from "../atoms/Button";
import { EmptyState } from "../molecules/EmptyState";
import { ListRow } from "../molecules/ListRow";
import { Screen } from "../templates/Screen";

export function HistoryPage() {
  const { history: words, pages, actions } = useWords();
  const { go, up } = useNavigation();
  const { history, clearHistory } = useShelf();
  return (
    <Screen
      title={pages.history}
      onBack={up}
      scrollKey="history"
      actions={
        history.length > 0 && (
          <Button variant="ghost" onClick={clearHistory}>
            {actions.erase}
          </Button>
        )
      }
    >
      {history.length === 0 && <EmptyState words={words.emptyWords}>{words.empty}</EmptyState>}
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
