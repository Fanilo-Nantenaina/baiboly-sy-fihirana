import { useAsync } from "../../application/useAsync";
import { chapterName, type VerseRange } from "../../domain/chapters";
import { api } from "../../infrastructure/api";
import { Button } from "../atoms/Button";
import { Icon } from "../atoms/Icon";
import { NumberGrid } from "../molecules/NumberGrid";

interface VersePickerProps {
  book: string;
  chapter: number;
  range: VerseRange | null;
  onSelect: (n: number) => void;
  onWhole: () => void;
  onAddWhole: () => void;
}

export function VersePicker({
  book,
  chapter,
  range,
  onSelect,
  onWhole,
  onAddWhole,
}: VersePickerProps) {
  const whole = `${book} ${chapter}`;
  const answer = useAsync(() => api.ask(whole, "bible"), [whole]).data?.answer;
  const verses = answer?.type === "passages" ? answer.value[0].verses : [];
  return (
    <>
      <div className="whole-chapter">
        <Button onClick={onWhole}>
          Sokafana manontolo ny {chapterName(chapter).toLowerCase()}
        </Button>
        <Button variant="chip" aria-label="Ampiana manontolo ny toko" onClick={onAddWhole}>
          <Icon name="add" />
        </Button>
      </div>
      <p className="picker-hint">
        Na fidina ny andininy voalohany, dia ny farany raha andininy maromaro.
      </p>
      <NumberGrid
        numbers={verses.map(({ n }) => n)}
        label={(n) => `Andininy ${n}`}
        range={range}
        onSelect={onSelect}
      />
    </>
  );
}
