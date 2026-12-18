import type { Answer } from "../../domain/types";
import { HymnView } from "./HymnView";
import { PassageView } from "./PassageView";
import { SearchResults } from "./SearchResults";

export function AnswerView({
  answer,
  onOpen,
}: {
  answer: Answer;
  onOpen: (query: string) => void;
}) {
  switch (answer.type) {
    case "hymn":
      return <HymnView hymn={answer.value} />;
    case "passages":
      return (
        <>
          {answer.value.map((passage, index) => (
            <PassageView key={`${passage.label}-${index}`} passage={passage} />
          ))}
        </>
      );
    case "search":
      return <SearchResults hits={answer.value} onOpen={onOpen} />;
    case "nothing":
      return null;
  }
}
