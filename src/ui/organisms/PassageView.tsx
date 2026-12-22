import { useSettings } from "../../application/settings/store";
import type { Selection } from "../../application/useSelection";
import type { Passage } from "../../domain/types";
import { Button } from "../atoms/Button";
import { Heading } from "../atoms/Heading";
import { VerseLine } from "../molecules/VerseLine";

interface PassageViewProps {
  passage: Passage;
  selection: Selection;
  onOpen: (query: string) => void;
}

export function PassageView({ passage, selection, onOpen }: PassageViewProps) {
  const { reading } = useSettings().settings;
  const { book, book_name, chapter, label, verses } = passage;
  const spansChapters = verses.some((verse) => verse.chapter !== chapter);
  const wholeChapter = `${book_name} ${chapter}`;
  return (
    <article className={reading.versePerLine ? "passage" : "passage passage--flowing"}>
      <Heading level={2}>{label}</Heading>
      {verses.map((verse) => {
        const id = { book, chapter: verse.chapter, n: verse.n };
        return (
          <VerseLine
            key={`${verse.chapter}:${verse.n}`}
            verse={verse}
            showChapter={spansChapters}
            reading={reading}
            selected={selection.has(id)}
            onToggle={() => selection.toggle(id)}
          />
        );
      })}
      {label !== wholeChapter && (
        <Button variant="ghost" onClick={() => onOpen(wholeChapter)}>
          Vakio manontolo ny toko {chapter}
        </Button>
      )}
    </article>
  );
}
