import { useMemo } from "react";
import { groupBySection } from "../../domain/hymnSections";
import type { HymnSummary } from "../../domain/types";
import { Heading } from "../atoms/Heading";
import { ListRow } from "../molecules/ListRow";

interface HymnIndexProps {
  hymns: HymnSummary[];
  /** Un recueil rangé par page n’a pas de parties. */
  sectioned: boolean;
  onSelect: (mark: string) => void;
}

/** Une initiale ne reste pas seule au bout d’une ligne. */
const unbroken = (name: string) => name.replaceAll(". ", ".\u00a0");

export function HymnIndex({ hymns, sectioned, onSelect }: HymnIndexProps) {
  const groups = useMemo(
    () => (sectioned ? groupBySection(hymns) : [{ section: null, opensPart: false, hymns }]),
    [hymns, sectioned],
  );
  return groups.map(({ section, opensPart, hymns: members }) => (
    <section key={members[0]?.number ?? 0} className="hymn-index">
      {section && opensPart && <Heading level={3}>{section.part}</Heading>}
      {section?.title && <h4 className="summary">{section.title}</h4>}
      <ul className="list">
        {members.map((hymn) => (
          <ListRow
            key={hymn.number}
            lead={hymn.mark}
            title={hymn.first_line}
            aside={hymn.author && unbroken(hymn.author)}
            onSelect={() => onSelect(hymn.mark)}
          />
        ))}
      </ul>
    </section>
  ));
}
