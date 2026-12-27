import type { Sequence } from "../../application/navigation/model";
import type { Selection } from "../../application/useSelection";
import type { Answer } from "../../domain/types";
import { BoardView } from "./BoardView";
import { HymnView } from "./HymnView";
import { PassageView } from "./PassageView";
import { PrayerView } from "./PrayerView";
import { SearchResults } from "./SearchResults";

interface AnswerViewProps {
  answer: Answer;
  selection: Selection;
  focus?: number;
  onOpen: (query: string, sequence?: Sequence) => void;
  onPeek: (query: string) => void;
  onWhole: (query: string, verse: number) => void;
}

export function AnswerView({ answer, selection, focus, onOpen, onPeek, onWhole }: AnswerViewProps) {
  switch (answer.type) {
    case "hymn":
      return <HymnView hymn={answer.value} />;
    case "passages":
      return answer.value.map((passage, index) => (
        <PassageView
          key={`${passage.label}-${index}`}
          passage={passage}
          selection={selection}
          focus={focus}
          onPeek={onPeek}
          onWhole={onWhole}
        />
      ));
    case "prayer":
      return <PrayerView prayer={answer.value} onPeek={onPeek} />;
    case "board":
      return <BoardView board={answer.value} onOpen={onOpen} />;
    case "search":
      return <SearchResults results={answer.value} onOpen={onOpen} />;
    case "nothing":
      return null;
  }
}
