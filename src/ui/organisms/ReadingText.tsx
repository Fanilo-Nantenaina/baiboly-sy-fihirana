import { useAsync } from "../../application/useAsync";
import type { Selection } from "../../application/useSelection";
import type { NamedReading } from "../../domain/types";
import { api } from "../../infrastructure/api";
import { Message } from "../atoms/Message";
import { SegmentedControl } from "../molecules/SegmentedControl";
import { PassageView } from "./PassageView";

interface ReadingTextProps {
  /** Le texte lu, ou ceux entre lesquels le livre laisse choisir. */
  choices: NamedReading[];
  /** Référence retenue ; la première à défaut. */
  chosen?: string;
  onChoose: (reference: string) => void;
  selection: Selection;
  onPeek: (query: string) => void;
  onWhole: (query: string, verse: number) => void;
}

/** Lecture du jour en entier, à sa place dans le culte. */
export function ReadingText(props: ReadingTextProps) {
  const { choices, chosen, onChoose, selection, onPeek, onWhole } = props;
  const reading = choices.find(({ reference }) => reference === chosen) ?? choices[0];
  const { kind, label, reference, absent } = reading;
  const reply = useAsync(
    () => (absent ? Promise.resolve(null) : api.ask(reference, "bible")),
    [reference, absent],
  ).data;
  const answer = reply?.answer;
  return (
    <section className="service-reading">
      <h4 className="reading-title">{label ?? kind}</h4>
      {choices.length > 1 && (
        <SegmentedControl
          label={`Teksta ho an’ny ${kind}`}
          segments={choices.map(({ reference }) => ({ value: reference, label: reference }))}
          value={reference}
          onChange={onChoose}
        />
      )}
      {absent && <Message>{reference} : tsy ao amin’ity Baiboly ity.</Message>}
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
