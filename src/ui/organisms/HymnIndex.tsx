import { useMemo } from "react";
import { groupBySection } from "../../domain/hymnSections";
import type { HymnSummary } from "../../domain/types";
import { Heading } from "../atoms/Heading";
import { ListRow } from "../molecules/ListRow";

interface HymnIndexProps {
  hymns: HymnSummary[];
  onSelect: (number: number) => void;
}

export function HymnIndex({ hymns, onSelect }: HymnIndexProps) {
  const groups = useMemo(() => groupBySection(hymns), [hymns]);
  return groups.map(({ section, opensPart, hymns: members }) => (
    <section key={members[0]?.number} className="hymn-index">
      {section && opensPart && <Heading level={3}>{section.part}</Heading>}
      {section?.title && <h4 className="hymn-index__title">{section.title}</h4>}
      <ul className="list">
        {members.map((hymn) => (
          <ListRow
            key={hymn.number}
            lead={hymn.number}
            title={hymn.first_line}
            onSelect={() => onSelect(hymn.number)}
          />
        ))}
      </ul>
    </section>
  ));
}
