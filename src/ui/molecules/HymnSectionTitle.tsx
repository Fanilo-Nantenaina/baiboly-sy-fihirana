import type { HymnSection } from "../../domain/types";

export function HymnSectionTitle({ section }: { section: HymnSection }) {
  return (
    <div className="hymn-section">
      {section.title && <p className="hymn-section__part">{section.part}</p>}
      <p className="hymn-section__title">{section.title ?? section.part}</p>
    </div>
  );
}
