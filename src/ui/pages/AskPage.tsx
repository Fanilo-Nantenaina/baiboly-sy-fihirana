import { useAsync } from "../../application/useAsync";
import { useNavigation } from "../../application/navigation";
import { api } from "../../infrastructure/api";
import type { Answer } from "../../domain/types";
import { Message } from "../atoms/Message";
import { SearchBar } from "../molecules/SearchBar";
import { AnswerView } from "../organisms/AnswerView";
import { Screen } from "../templates/Screen";
import { SettingsButton } from "../molecules/SettingsButton";

const NOTHING: Answer = { type: "nothing" };

export function AskPage({ query }: { query: string }) {
  const { open } = useNavigation();
  const answer = useAsync(() => (query ? api.ask(query) : Promise.resolve(NOTHING)), [query]);
  return (
    <Screen
      title="Baiboly sy Fihirana"
      actions={<SettingsButton />}
      toolbar={<SearchBar value={query} onSubmit={open} autoFocus={!query} />}
      error={answer.error}
    >
      {!query && (
        <Message>
          Soraty ny laharan’ny hira (452, fan 12, a 3), andinin-teny iray na maromaro (Jao 3:16 ;
          Sal 23), na teny hotadiavina.
        </Message>
      )}
      {answer.data && <AnswerView answer={answer.data} onOpen={open} />}
    </Screen>
  );
}
