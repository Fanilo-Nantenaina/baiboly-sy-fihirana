import { useAnnotations } from "../../application/annotations/store";
import { useNavigation } from "../../application/navigation/store";
import { useShelf } from "../../application/shelf/store";
import { Heading } from "../atoms/Heading";
import { Icon } from "../atoms/Icon";
import { ListRow } from "../molecules/ListRow";

export function CollectionLinks() {
  const { go } = useNavigation();
  const { collections } = useShelf();
  if (collections.length === 0) return null;
  return (
    <section className="home-section">
      <Heading level={3}>Lisitra</Heading>
      <ul className="list">
        {collections.map(({ id, name, entries }) => (
          <ListRow
            key={id}
            lead={<Icon name="list" />}
            title={name}
            detail={entries.map((entry) => entry.label).join(" · ")}
            onSelect={() => go({ tab: "ask", collection: id })}
          />
        ))}
      </ul>
    </section>
  );
}

export function AnnotationLink() {
  const { go } = useNavigation();
  const { verses } = useAnnotations();
  const notes = verses.filter(({ note }) => note).length;
  if (verses.length === 0) return null;
  return (
    <section className="home-section">
      <Heading level={3}>Marika sy naoty</Heading>
      <ul className="list">
        <ListRow
          lead={<Icon name="marker" />}
          title={`${verses.length} andininy voamarika`}
          detail={notes > 0 && `${notes} misy naoty`}
          onSelect={() => go({ tab: "ask", annotations: true })}
        />
      </ul>
    </section>
  );
}
