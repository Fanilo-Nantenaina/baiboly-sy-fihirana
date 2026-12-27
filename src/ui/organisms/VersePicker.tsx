import { usePassages } from "../../application/content/texts";
import { chapterName, type VerseRange } from "../../domain/chapters";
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
  const [passage] = usePassages(whole).passages;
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
        numbers={passage?.verses.map(({ n }) => n) ?? []}
        label={(n) => `Andininy ${n}`}
        range={range}
        onSelect={onSelect}
      />
    </>
  );
}
