import { useWords } from "../../application/language/store";
import { useAnnotations } from "../../application/annotations/store";
import { useNavigation } from "../../application/navigation/store";
import { placeOf } from "../../application/shelf/collections";
import { useShelf } from "../../application/shelf/store";
import { Heading } from "../atoms/Heading";
import { Icon } from "../atoms/Icon";
import { CollectionRows } from "../molecules/CollectionRows";
import { ListRow } from "../molecules/ListRow";

export function CollectionLinks() {
  const { pages } = useWords();
  const { go } = useNavigation();
  const { collections } = useShelf();
  if (collections.length === 0) return null;
  return (
    <section className="home-section">
      <Heading level={3}>{pages.collections}</Heading>
      <CollectionRows collections={collections} onSelect={(id) => go(placeOf(id))} />
    </section>
  );
}

export function AnnotationLink() {
  const { pages, marks } = useWords();
  const { go } = useNavigation();
  const { verses } = useAnnotations();
  const notes = verses.filter(({ note }) => note).length;
  if (verses.length === 0) return null;
  return (
    <section className="home-section">
      <Heading level={3}>{pages.annotations}</Heading>
      <ul className="list">
        <ListRow
          lead={<Icon name="marker" inked />}
          title={marks.count(verses.length)}
          detail={notes > 0 && marks.countNotes(notes)}
          onSelect={() => go({ tab: "menu", page: "annotations" })}
        />
      </ul>
    </section>
  );
}
