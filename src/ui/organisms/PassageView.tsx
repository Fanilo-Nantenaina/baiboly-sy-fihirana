import { useSettings } from "../../application/settings/store";
import type { Passage } from "../../domain/types";
import { Heading } from "../atoms/Heading";
import { VerseLine } from "../molecules/VerseLine";

export function PassageView({ passage }: { passage: Passage }) {
  const { reading } = useSettings().settings;
  const spansChapters = passage.verses.some((verse) => verse.chapter !== passage.chapter);
  return (
    <article className={reading.versePerLine ? "passage" : "passage passage--flowing"}>
      <Heading level={3}>{passage.label}</Heading>
      {passage.verses.map((verse) => (
        <VerseLine
          key={`${verse.chapter}:${verse.n}`}
          verse={verse}
          showChapter={spansChapters}
          reading={reading}
        />
      ))}
    </article>
  );
}
