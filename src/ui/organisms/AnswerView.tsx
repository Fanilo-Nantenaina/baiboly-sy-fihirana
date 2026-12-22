import type { Selection } from "../../application/useSelection";
import type { Answer } from "../../domain/types";
import { HymnView } from "./HymnView";
import { PassageView } from "./PassageView";
import { SearchResults } from "./SearchResults";

interface AnswerViewProps {
  answer: Answer;
  selection: Selection;
  onOpen: (query: string) => void;
}

export function AnswerView({ answer, selection, onOpen }: AnswerViewProps) {
  switch (answer.type) {
    case "hymn":
      return <HymnView hymn={answer.value} />;
    case "passages":
      return answer.value.map((passage, index) => (
        <PassageView
          key={`${passage.label}-${index}`}
          passage={passage}
          selection={selection}
          onOpen={onOpen}
        />
      ));
    case "search":
      return <SearchResults results={answer.value} onOpen={onOpen} />;
    case "nothing":
      return null;
  }
}
