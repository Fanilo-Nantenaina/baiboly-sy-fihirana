import type { Words } from "../../application/language/catalogs";
import { useWords } from "../../application/language/store";
import { useMemo, useState } from "react";
import { useAnnotations } from "../../application/annotations/store";
import { useNavigation } from "../../application/navigation/store";
import {
  availableFilters,
  byBook,
  filterAnnotations,
  type AnnotationFilter,
} from "../../domain/annotations";
import { Heading } from "../atoms/Heading";
import { Icon } from "../atoms/Icon";
import { MarkDot } from "../atoms/MarkDot";
import { EmptyState } from "../molecules/EmptyState";
import { FilterStrip } from "../molecules/FilterStrip";
import { ListRow } from "../molecules/ListRow";
import { Screen } from "../templates/Screen";

function filterContent(filter: AnnotationFilter, marks: Words["marks"]) {
  if (filter === "all") return marks.all;
  if (filter === "notes") {
    return (
      <>
        <Icon name="note" /> {marks.notes}
      </>
    );
  }
  return (
    <>
      <MarkDot color={filter} /> {marks.colors[filter]}
    </>
  );
}

export function AnnotationsPage() {
  const { pages, marks, actions } = useWords();
  const { go, up } = useNavigation();
  const { verses } = useAnnotations();
  const [chosen, setChosen] = useState<AnnotationFilter>("all");
  const filters = useMemo(() => availableFilters(verses), [verses]);
  const filter = filters.includes(chosen) ? chosen : "all";
  const groups = useMemo(() => byBook(filterAnnotations(verses, filter)), [verses, filter]);
  return (
    <Screen
      title={pages.annotations}
      onBack={up}
      scrollKey={`annotations-${filter}`}
      toolbar={
        filters.length > 2 && (
          <FilterStrip
            label={actions.filter}
            options={filters.map((value) => ({ value, content: filterContent(value, marks) }))}
            value={filter}
            onChange={setChosen}
          />
        )
      }
    >
      {verses.length === 0 && <EmptyState words={marks.emptyWords}>{marks.empty}</EmptyState>}
      <div key={filter} className="annotations">
        {groups.map(({ book, verses }) => (
          <section key={book}>
            <Heading level={3}>{book}</Heading>
            <ul className="list">
              {verses.map(({ label, text, color, note }) => (
                <ListRow
                  key={label}
                  lead={color ? <MarkDot color={color} labelled /> : <Icon name="note" />}
                  title={label}
                  detail={
                    <>
                      {note && <span className="annotations__note">{note}</span>}
                      {text}
                    </>
                  }
                  onSelect={() => go({ tab: "menu", page: "annotations", query: label })}
                />
              ))}
            </ul>
          </section>
        ))}
      </div>
    </Screen>
  );
}
