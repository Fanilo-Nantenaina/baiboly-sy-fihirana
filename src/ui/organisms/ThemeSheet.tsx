import { hymnRefOf } from "../../domain/hymnEntry";
import type { Entry, HymnTheme } from "../../domain/types";
import { FilterStrip } from "../molecules/FilterStrip";
import { ListRow } from "../molecules/ListRow";
import { Sheet } from "../molecules/Sheet";

interface ThemeSheetProps {
  themes: HymnTheme[];
  /** Thème montré ; fermée sans lui. */
  value: string | null;
  onChange: (theme: string) => void;
  onChoose: (hymn: Entry) => void;
  onClose: () => void;
}

/** Tous les chants d’un thème du recueil. */
export function ThemeSheet({ themes, value, onChange, onChoose, onClose }: ThemeSheetProps) {
  const theme = themes.find(({ id }) => id === value);
  return (
    <Sheet title="Hira azo atao eto" open={theme !== undefined} onClose={onClose}>
      {theme && (
        <>
          <FilterStrip
            label="Loha-hevitra"
            options={themes.map(({ id, title }) => ({ value: id, content: title }))}
            value={theme.id}
            onChange={onChange}
          />
          <ul key={theme.id} className="list theme-list">
            {theme.entries.map((entry) => (
              <ListRow
                key={entry.query}
                lead={<span className="theme-list__mark">{hymnRefOf(entry)?.mark}</span>}
                title={entry.detail}
                onSelect={() => {
                  onClose();
                  onChoose(entry);
                }}
              />
            ))}
          </ul>
        </>
      )}
    </Sheet>
  );
}
