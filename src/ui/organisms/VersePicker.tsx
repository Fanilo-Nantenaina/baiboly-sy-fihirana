import { useWords } from "../../application/language/store";
import { usePassages } from "../../application/content/texts";
import type { VerseRange } from "../../domain/chapters";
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
  const { bible } = useWords();
  const whole = `${book} ${chapter}`;
  const [passage] = usePassages(whole).passages;
  return (
    <>
      <div className="whole-chapter">
        <Button onClick={onWhole}>{bible.openChapter(chapter)}</Button>
        <Button variant="chip" aria-label={bible.addChapter} onClick={onAddWhole}>
          <Icon name="add" />
        </Button>
      </div>
      <p className="picker-hint">{bible.chooseVerse}</p>
      <NumberGrid
        numbers={passage?.verses.map(({ n }) => n) ?? []}
        label={bible.verse}
        range={range}
        onSelect={onSelect}
      />
    </>
  );
}
