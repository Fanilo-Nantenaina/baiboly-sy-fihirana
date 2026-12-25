import { useAsync } from "../../application/useAsync";
import type { Selection } from "../../application/useSelection";
import type { NamedReading } from "../../domain/types";
import { api } from "../../infrastructure/api";
import { Message } from "../atoms/Message";
import { PassageView } from "./PassageView";

interface ReadingTextProps {
  reading: NamedReading;
  selection: Selection;
  onPeek: (query: string) => void;
  onWhole: (query: string, verse: number) => void;
}

/** Lecture du jour en entier, à sa place dans le culte. */
export function ReadingText({ reading, selection, onPeek, onWhole }: ReadingTextProps) {
  const { kind, label, reference, absent } = reading;
  const reply = useAsync(
    () => (absent ? Promise.resolve(null) : api.ask(reference, "bible")),
    [reference, absent],
  ).data;
  const answer = reply?.answer;
  return (
    <section className="service-reading">
      <h4 className="reading-title">{label ?? kind}</h4>
      {absent && <Message>{reference} : tsy ao amin’ity Baiboly ity.</Message>}
      {answer?.type === "passages" &&
        answer.value.map((passage) => (
          <PassageView
            key={passage.label}
            passage={passage}
            selection={selection}
            onPeek={onPeek}
            onWhole={onWhole}
          />
        ))}
    </section>
  );
}
