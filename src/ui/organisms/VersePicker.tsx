import { useAsync } from "../../application/useAsync";
import { chapterName, numbersBySection, type VerseRange } from "../../domain/chapters";
import { api } from "../../infrastructure/api";
import { Button } from "../atoms/Button";
import { NumberGrid } from "../molecules/NumberGrid";

interface VersePickerProps {
  book: string;
  chapter: number;
  range: VerseRange | null;
  onSelect: (n: number) => void;
  onWhole: () => void;
}

export function VersePicker({ book, chapter, range, onSelect, onWhole }: VersePickerProps) {
  const whole = `${book} ${chapter}`;
  const answer = useAsync(() => api.ask(whole, "bible"), [whole]).data?.answer;
  const verses = answer?.type === "passages" ? answer.value[0].verses : [];
  return (
    <>
      <Button className="button--wide" onClick={onWhole}>
        Sokafy manontolo ny {chapterName(chapter).toLowerCase()}
      </Button>
      <p className="picker-hint">
        Na safidio ny andininy voalohany, dia ny farany raha andininy maromaro.
      </p>
      {numbersBySection(verses).map(({ heading, numbers }) => (
        <section key={numbers[0]} className="verse-section">
          {heading && <h3 className="summary">{heading}</h3>}
          <NumberGrid
            numbers={numbers}
            label={(n) => `Andininy ${n}`}
            range={range}
            onSelect={onSelect}
          />
        </section>
      ))}
    </>
  );
}
